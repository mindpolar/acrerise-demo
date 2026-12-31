import * as THREE from "three";
import { HOMES, type HomeId } from "@/shared/building";
import type { PlaceId } from "@/shared/content";
import { FAR, INK, MELT, lineMaterial, meltAway, solidMaterial } from "./build";
import { HomeModel } from "./home";
import { GROUND_Y, Tower } from "./tower";
import { Fair } from "./fair";
import { letteringMesh } from "./lettering";
import { Town } from "./town";

export type Beat = "rise" | "tower" | "real" | "city" | "world";
/** Where the camera looks, from which side, how much height it sees, and its lens. */
type Pose = { x: number; y: number; z: number; az: number; pol: number; h: number; fov: number; sx: number; sy: number };

const FOV = 24;
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => { const c = clamp(t); return c * c * (3 - 2 * c); };
const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function mix(a: Pose, b: Pose, t: number): Pose {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const out = {} as Pose;
  for (const k of Object.keys(a) as (keyof Pose)[]) out[k] = lerp(a[k], b[k], t);
  // Heights grow by factors, so the pull-back feels even.
  out.h = Math.exp(lerp(Math.log(a.h), Math.log(b.h), t));
  return out;
}

/** The photograph's framing. The tower beat ends in exactly this view. */
export const PHOTO = {
  wide: { aspect: 1.5, h: 108, y: -4.5, shift: 0 },
  tall: { aspect: 2 / 3, h: 140, y: -7, shift: 0 },
} as const;

/** Rooms you can stand in: where from, where to. Home coordinates. */
const STAND: Record<HomeId, Record<string, [number, number, number, number]>> = {
  A: { living: [5.6, 2.95, 1.5, 8.6], main: [7.05, 8.7, 10.9, 6.5] },
  B: { living: [0.5, 2.6, 5.6, 8.9] },
};

type Options = { canvas: HTMLCanvasElement; stage: HTMLElement; still: boolean; labels: () => Map<string, HTMLElement>; lead: (key: string) => SVGLineElement | null; onPick: (room: string) => void; onArrive: () => void };

const TOWER_AZ = 0.68;
/** Spots on the tower that open a picture. */
const SPOTS: Record<string, [number, number, number]> = {
  terrace: [4, 33.5, 8],
  home: [9, 1.5, 9],
  "sky-garden": [-8, -8, 8.6],
  pool: [6, GROUND_Y + 0.4, 25],
  lobby: [9, GROUND_Y + 2, 10],
};

export class DrawingScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(FOV, 1, 1, 1000);
  private sun = new THREE.DirectionalLight("#fff6ea", 0);
  private sky = new THREE.HemisphereLight("#ffffff", "#e0e0de", 3.1);
  private ground: THREE.Mesh<THREE.PlaneGeometry, THREE.ShadowMaterial>;
  private fair: Fair;
  private words: Partial<Record<"top" | "rise" | "left" | "right" | "tower", THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>>> = {};
  private family: string;
  private tall: boolean | null = null;
  /** The slow turn of the camera at the end. */
  private drift = 0;
  private clock = 0;
  private homes: Record<HomeId, HomeModel>;
  private tower: Tower;
  private town: Town;
  private homeLines = lineMaterial(INK.line, 1.4);
  private towerLines = lineMaterial(INK.line, 1);
  private placeLines = meltAway(lineMaterial(INK.line, 1.2), MELT, FAR);
  private townLines = meltAway(lineMaterial("#a3a3a0", 1), MELT, FAR);
  private solid = solidMaterial();
  private townSolid = meltAway(solidMaterial(), MELT, FAR);

  private want = { rise: 0, tower: 0, real: 0, city: 0, world: 0 };
  private now = { rise: 0, tower: 0, real: 0, city: 0, world: 0, focus: 0, route: 0 };
  private home: HomeId = "A";
  private room: string | null = null;
  private inside = false;
  private told = false;
  private place: PlaceId | null = null;
  private roomPose: Pose | null = null;
  private roomGoal: Pose | null = null;
  private turn = { az: 0, pol: 0, vaz: 0, vpol: 0, held: false };
  private anchor = { h: 14, sx: 0, sy: 0 };
  private size = { w: 1, h: 1 };
  private frame = 0;
  private last = 0;
  private dirty = true;
  private shown = false;
  private watch: IntersectionObserver;
  private resizer: ResizeObserver;
  private off = new AbortController();
  private v = new THREE.Vector3();

  constructor(private o: Options) {
    this.renderer = new THREE.WebGLRenderer({ canvas: o.canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.homes = { A: new HomeModel("A", this.homeLines, this.solid), B: new HomeModel("B", this.homeLines, this.solid) };
    this.tower = new Tower(this.towerLines, this.solid);
    this.town = new Town(this.placeLines, this.townLines, this.townSolid);
    this.town.group.position.y = GROUND_Y;

    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.radius = 4;
    const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.ground = new THREE.Mesh(plane, new THREE.ShadowMaterial({ color: INK.ink, opacity: 0, transparent: true }));
    this.ground.receiveShadow = true;
    this.ground.scale.setScalar(3000);
    this.family = getComputedStyle(o.stage).fontFamily;
    this.fair = new Fair(this.placeLines, this.townSolid);
    this.town.group.add(this.fair.group);
    this.scene.add(this.sky, this.sun, this.sun.target, this.ground, this.homes.A.group, this.homes.B.group, this.tower.group, this.town.group);

    this.resizer = new ResizeObserver(() => this.measure());
    this.resizer.observe(o.stage);
    this.watch = new IntersectionObserver(([e]) => {
      this.shown = e.isIntersecting;
      cancelAnimationFrame(this.frame);
      if (this.shown) { this.last = 0; this.frame = requestAnimationFrame(this.tick); }
    });
    this.watch.observe(o.stage);
    this.drag();
    this.measure();
    void this.warm();
  }

  /**
   * Draws every stage of the story once, a frame each, while the flat plan still
   * covers the canvas. Otherwise each first appearance would hold up the scroll.
   */
  private async warm() {
    await this.renderer.compileAsync(this.scene, this.camera).catch(() => {});
    const stages: Partial<typeof this.now>[] = [{ rise: 0.7 }, { rise: 1 }, { rise: 1, tower: 0.5 }, { rise: 1, tower: 1 }, { rise: 1, tower: 1, city: 1 }];
    for (const stage of stages) {
      await new Promise(requestAnimationFrame);
      if (this.off.signal.aborted || this.now.rise > 0 || this.want.rise > 0) return;
      const real = this.now;
      this.now = { ...real, ...stage };
      this.draw(true);
      this.now = real;
      this.draw();
    }
  }

  setBeat(beat: Beat, t: number) {
    const v = this.o.still ? (t > 0.3 ? 1 : 0) : clamp(t);
    if (v !== this.want[beat]) { this.want[beat] = v; this.dirty = true; }
  }

  setHome(id: HomeId) { this.home = id; this.dirty = true; this.measure(); }

  setRoom(id: string | null, inside: boolean) {
    this.room = id;
    this.inside = inside;
    this.told = false;
    this.roomGoal = this.poseForRoom();
    this.turn.vaz = this.turn.vpol = 0;
    this.dirty = true;
  }

  setPlace(id: PlaceId | null) {
    if (id !== this.place) this.now.route = 0;
    this.place = id;
    this.dirty = true;
  }

  /** Lines the camera up with the plan that is drawn in the page. */
  measure() {
    const { stage } = this.o;
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) return;
    if (w !== this.size.w || h !== this.size.h) {
      this.size = { w, h };
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, w < 700 ? 1.5 : 2));
      this.renderer.setSize(w, h, false);
    }
    if (this.tall !== !this.wide) { this.tall = !this.wide; this.write(); }
    const plan = stage.querySelector("[data-plan-anchor]");
    if (plan) {
      const s = stage.getBoundingClientRect();
      const r = plan.getBoundingClientRect();
      const px = r.width / 12;
      this.anchor = { h: h / px, sx: (r.left + r.width / 2 - s.left - w / 2) / w, sy: (r.top + r.height / 2 - s.top - h / 2) / h };
    }
    const title = stage.querySelector("[data-title]");
    if (plan && title && this.words.top) {
      const r = plan.getBoundingClientRect();
      const t = title.getBoundingClientRect();
      const px = r.width / 12;
      const em = parseFloat(getComputedStyle(title).fontSize) / px;
      this.words.top.scale.setScalar(em);
      this.words.top.position.set((t.left + t.width / 2 - r.left) / px - 3, 0.02, (t.top + t.height / 2 - r.top) / px + 3);
    }
    this.roomGoal = this.poseForRoom();
    this.dirty = true;
  }

  /** The headlines, lettered into the scene. */
  private write() {
    for (const w of Object.values(this.words)) { w.removeFromParent(); w.geometry.dispose(); w.material.map?.dispose(); w.material.dispose(); }
    const make = (lines: string[], align?: "left" | "right") => {
      const m = letteringMesh(lines, this.family, INK.ink, align);
      this.scene.add(m);
      return m;
    };
    const flat = (m: THREE.Object3D, x: number, y: number, z: number, em: number) => {
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, y, z);
      m.scale.setScalar(em);
    };
    this.words = { top: make(this.tall ? ["See it before", "it stands."] : ["See it before it stands."]), rise: make(["Every wall", "starts as a line."]) };
    flat(this.words.top!, 3, 0.02, 0, 1);
    flat(this.words.rise!, this.tall ? 4.4 : 3.6, 0.02, 16.9, this.tall ? 1.3 : 1.4);
    if (this.tall) {
      this.words.tower = make(["Every home", "is a corner."]);
      this.words.tower.position.set(0, 47, 0);
      this.words.tower.rotation.y = TOWER_AZ;
      this.words.tower.scale.setScalar(7);
    } else {
      this.words.left = make(["Every home"], "right");
      this.words.right = make(["is a corner."], "left");
    }
  }

  private get wide() { return this.size.w >= 900; }

  /** The height to show so that something w by h metres fits the free area. */
  private fit(w: number, h: number) {
    const aspect = this.size.w / this.size.h;
    return this.wide ? Math.max(h / 0.86, w / (aspect * 0.86)) : Math.max(h / 0.72, w / (aspect * 0.94));
  }

  private poseForRoom(): Pose | null {
    const room = HOMES[this.home].rooms.find((r) => r.id === this.room);
    if (!room) return null;
    const at = this.inside && STAND[this.home][room.id];
    if (at) {
      const [u0, v0, u1, v1] = at;
      const dx = u0 - u1;
      const dz = v0 - v1;
      const eye = 1.62;
      const look = 1.2;
      const flat = Math.hypot(dx, dz);
      const dist = Math.hypot(flat, eye - look);
      // Framed like the painted room that fades in over it: 3 by 2, covering the stage.
      const aspect = this.size.w / this.size.h;
      const tan = Math.tan((60 * Math.PI) / 360) * Math.min(1, 1.5 / aspect);
      return { x: u1 - 3, y: look, z: v1 + 3, az: Math.atan2(dx, dz), pol: Math.atan2(flat, eye - look), h: 2 * dist * tan, fov: (360 / Math.PI) * Math.atan(tan), sx: 0, sy: 0 };
    }
    return { x: room.center.u - 3, y: 0.7, z: room.center.v + 3, az: 0.42, pol: 0.62, h: this.fit(this.wide ? 10 : 8, 7.6), fov: FOV, sx: 0, sy: -0.02 };
  }

  private pose(): Pose {
    const n = this.now;
    const plan: Pose = { x: 3, y: 0, z: 7.5, az: 0, pol: 0.0004, h: this.anchor.h, fov: FOV, sx: this.anchor.sx, sy: this.anchor.sy };
    const model: Pose = { x: 3, y: 0.6, z: 9.9, az: 0.52, pol: 0.74, h: this.fit(this.wide ? 17.5 : 16.6, 19), fov: FOV, sx: 0, sy: this.wide ? -0.045 : -0.03 };
    const p = this.size.w > this.size.h ? PHOTO.wide : PHOTO.tall;
    const aspect = this.size.w / this.size.h;
    // The photograph covers the stage; past its own shape it is cropped top and bottom.
    const crop = Math.min(1, p.aspect / aspect);
    const shown = Math.max(1, p.aspect / aspect);
    const dist = p.h / (2 * Math.tan((FOV * Math.PI) / 360));
    const tower: Pose = { x: 0, y: p.y, z: 0, az: TOWER_AZ, pol: 1.5, h: p.h * crop, fov: (360 / Math.PI) * Math.atan((p.h * crop) / (2 * dist)), sx: p.shift * shown, sy: 0 };
    const city: Pose = { x: 0, y: GROUND_Y, z: 0, az: 0.2, pol: this.wide ? 0.72 : 0.5, h: Math.max(520, 500 / aspect), fov: FOV, sx: 0, sy: this.wide ? 0.015 : -0.04 };
    const world: Pose = { x: 6, y: GROUND_Y + (this.wide ? 22 : 30), z: this.wide ? 122 : 136, az: this.wide ? -0.32 : -0.1, pol: this.wide ? 1.2 : 1.05, h: this.wide ? Math.max(215, 340 / aspect) : 285, fov: 34, sx: 0, sy: this.wide ? 0.03 : 0 };
    let out = mix(plan, model, smooth(span(n.rise, 0.06, 0.85)));
    if (this.roomPose) out = mix(out, this.roomPose, n.focus);
    out = mix(out, tower, smooth(n.tower));
    out = mix(out, city, smooth(n.city));
    return mix(out, world, smooth(n.world));
  }

  private tick = (time: number) => {
    this.frame = requestAnimationFrame(this.tick);
    const dt = this.last ? Math.min(0.05, (time - this.last) / 1000) : 0.016;
    this.last = time;
    const { now, want, turn } = this;
    let moving = this.dirty;
    const follow = (key: keyof typeof now, goal: number, speed: number) => {
      const next = this.o.still ? goal : lerp(now[key], goal, 1 - Math.exp(-speed * dt));
      const v = Math.abs(goal - next) < 0.0004 ? goal : next;
      if (v !== now[key]) { now[key] = v; moving = true; }
    };
    follow("rise", want.rise, 7);
    follow("tower", want.tower, 6);
    follow("real", want.real, 9);
    follow("city", want.city, 6);
    follow("world", want.world, 6);
    // The town is alive: cars, the wheel, the balloon, and in the end a slow turn round it all.
    if (now.city > 0.7 && !this.o.still) {
      this.clock += dt;
      this.town.move(dt);
      this.fair.move(this.clock);
      moving = true;
    }
    if (now.world > 0.6) { if (!turn.held && !this.o.still) this.drift += dt * 0.055; }
    else if (this.drift) {
      this.drift = Math.atan2(Math.sin(this.drift), Math.cos(this.drift)) * Math.exp(-5 * dt);
      if (Math.abs(this.drift) < 0.0005 || this.o.still) this.drift = 0;
      moving = true;
    }
    follow("focus", this.roomGoal && want.tower < 0.02 && want.rise > 0.7 ? 1 : 0, 4.2);
    if (this.place && now.route < 1 && now.city > 0.6) {
      now.route = this.o.still ? 1 : Math.min(1, now.route + dt / 1.1);
      moving = true;
    }
    if (this.roomGoal) {
      if (!this.roomPose || now.focus === 0 || this.o.still) { this.roomPose = { ...this.roomGoal }; moving = true; }
      else {
        const k = 1 - Math.exp(-4.2 * dt);
        for (const key of Object.keys(this.roomGoal) as (keyof Pose)[]) {
          const d = this.roomGoal[key] - this.roomPose[key];
          if (Math.abs(d) > 0.0005) { this.roomPose[key] += d * k; moving = true; }
        }
      }
    } else if (now.focus === 0) this.roomPose = null;

    // Turning by hand works while a model stands still, and lets go again when the page moves on.
    const free = this.canTurn();
    if (!turn.held) {
      turn.az += turn.vaz * dt;
      turn.pol += turn.vpol * dt;
      const drag = Math.exp(-3.2 * dt);
      turn.vaz *= drag;
      turn.vpol *= drag;
      if (!free) { const back = Math.exp(-7 * dt); turn.az *= back; turn.pol *= back; }
      if (Math.abs(turn.vaz) + Math.abs(turn.vpol) > 0.002 || (!free && Math.abs(turn.az) + Math.abs(turn.pol) > 0.0005)) moving = true;
      else if (!free) turn.az = turn.pol = 0;
    }
    if (!moving) return;
    this.dirty = false;
    this.draw();
  };

  private canTurn() {
    const n = this.now;
    return (n.rise > 0.8 && n.tower < 0.04 && !this.inside) || (n.tower > 0.9 && n.real < 0.01) || n.city > 0.8;
  }

  /** @param hidden only fills the graphics memory; the page is left alone */
  private draw(hidden = false) {
    const { now, camera, size, turn } = this;
    const other: HomeId = this.home === "A" ? "B" : "A";
    const walls = smooth(span(now.rise, 0.08, 0.62));
    const life = smooth(span(now.rise, 0.5, 0.95));
    const open = !Tower.closed(now.tower);
    this.homes[other].group.visible = false;
    this.homes[this.home].group.visible = open;
    if (open) this.homes[this.home].set(walls, life);
    this.tower.set(now.tower);
    this.town.set(now.city);
    this.town.setRoute(now.city > 0.5 && now.world < 0.5 ? this.place : null, smooth(now.route));

    const p = this.pose();
    p.az += turn.az + this.drift;
    p.pol = Math.min(this.inside && now.focus > 0.5 && now.tower < 0.1 ? 1.62 : now.city > 0.5 ? 1.36 : 1.5, Math.max(0.0004, p.pol + turn.pol));
    const dist = p.h / (2 * Math.tan((p.fov * Math.PI) / 360));
    camera.position.set(p.x + dist * Math.sin(p.pol) * Math.sin(p.az), p.y + dist * Math.cos(p.pol), p.z + dist * Math.sin(p.pol) * Math.cos(p.az));
    camera.lookAt(p.x, p.y, p.z);
    camera.fov = p.fov;
    camera.near = Math.max(0.08, dist * 0.02);
    camera.far = dist * 5 + 60;
    camera.aspect = size.w / size.h;
    camera.setViewOffset(size.w, size.h, -p.sx * size.w, -p.sy * size.h, size.w, size.h);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    const floorY = now.tower > 0.001 ? this.tower.groundY - 0.02 : -0.22 * life - 0.002;
    this.ground.position.y = floorY;
    const show = (key: keyof typeof this.words, o: number) => {
      const m = this.words[key];
      if (!m) return;
      m.visible = o > 0.004;
      m.material.opacity = o;
    };
    show("top", 1 - span(now.rise, 0.2, 0.45));
    show("rise", span(now.rise, 0.55, 0.85) * (1 - span(now.tower, 0.05, 0.2)) * (1 - span(now.focus, 0, 0.4)));
    const stands = span(now.tower, 0.75, 1) * (1 - span(now.city, 0, 0.12));
    show("tower", stands);
    show("left", stands);
    show("right", stands);
    if (this.words.left && this.words.right) {
      const half = (p.h * size.w) / size.h / 2;
      const gap = 23;
      const em = Math.min(11, (half - gap - 4) / Math.max(this.words.left.userData.w, this.words.right.userData.w));
      for (const [m, s] of [[this.words.left, -1], [this.words.right, 1]] as const) {
        m.scale.setScalar(em);
        const d = s * (gap + (m.userData.w * em) / 2);
        m.position.set(Math.cos(p.az) * d, 14, -Math.sin(p.az) * d);
        m.rotation.y = p.az;
      }
    }

    const lit = life;
    this.sun.intensity = 1.9 * lit;
    this.sky.intensity = lerp(3.1, 2.25, lit);
    this.ground.material.opacity = 0.17 * lit;
    this.ground.visible = this.ground.material.opacity > 0.002;
    const reach = lerp(lerp(13, 62, smooth(now.tower)), 370, smooth(now.city));
    const cy = lerp(0, GROUND_Y / 2 + 14, smooth(now.tower));
    const [lx, lz] = [lerp(3, 0, now.tower), lerp(8, 0, now.tower)];
    this.sun.target.position.set(lx, cy, lz);
    this.sun.position.set(lx - reach * 0.55, cy + reach * 1.25, lz + reach * 0.62);
    this.sun.target.updateMatrixWorld();
    const sc = this.sun.shadow.camera;
    sc.left = sc.bottom = -reach;
    sc.right = sc.top = reach;
    sc.near = 0.1;
    sc.far = reach * 3.2;
    sc.updateProjectionMatrix();
    this.sun.shadow.normalBias = reach * 0.0016;

    this.homeLines.linewidth = lerp((size.h / this.anchor.h) * 0.028, this.wide ? 1.35 : 1, now.rise);
    this.towerLines.linewidth = this.wide ? 1.05 : 0.8;
    this.placeLines.linewidth = this.wide ? 1.25 : 0.9;
    this.towerLines.opacity = lerp(0.75, 0.26, now.city);
    this.townLines.linewidth = this.wide ? 1 : 0.7;

    this.sun.shadow.autoUpdate = lit > 0 || !this.sun.shadow.map;
    if (hidden) {
      this.renderer.render(this.scene, camera);
      return;
    }
    this.fade(".d1-flat", 1 - span(now.rise, 0.015, 0.06));
    this.fade("canvas", span(now.rise, 0, 0.02));
    this.fade(".d1-photo", now.city > 0.02 ? 0 : now.real);
    if (this.inside && !this.told && now.focus > 0.95 && this.roomGoal && Math.abs(this.roomPose!.x - this.roomGoal.x) + Math.abs(this.roomPose!.h - this.roomGoal.h) < 0.25) {
      this.told = true;
      this.o.onArrive();
    }
    const turns = String(this.canTurn());
    if (this.o.stage.dataset.turn !== turns) this.o.stage.dataset.turn = turns;
    this.renderer.render(this.scene, camera);
    this.label();
  }

  private faded: Record<string, number> = {};
  /** Fades one layer of the stage, and touches the page only when that changes. */
  private fade(layer: string, opacity: number) {
    if (this.faded[layer] === opacity) return;
    this.faded[layer] = opacity;
    const el = this.o.stage.querySelector<HTMLElement>(layer);
    if (el) el.style.opacity = String(opacity);
  }

  /** Pins every tag to its spot in the scene and draws the leader line to it. */
  private label() {
    const { now, size, v } = this;
    const home = now.rise > 0.86 && now.tower < 0.03 && !this.inside;
    const tower = now.tower > 0.94 && now.real < 0.015 && now.city < 0.02;
    const city = now.city > 0.86 && now.world < 0.03;
    const tags = this.o.labels();
    for (const [key, el] of tags) {
      const [kind, id] = key.split(":");
      let on = false;
      if (kind === "room") {
        const room = HOMES[this.home].rooms.find((r) => r.id === id);
        on = home && !!room && (this.room ? this.room === id : true);
        if (room) v.set(room.center.u - 3, 0.9, room.center.v + 3);
      } else if (kind === "tower") {
        on = tower;
        v.fromArray(SPOTS[id]);
      } else if (kind === "place") {
        const a = this.town.anchors.get(id as PlaceId);
        on = city && !!a;
        if (a) v.copy(a).setY(a.y + GROUND_Y);
      } else {
        on = city;
        v.set(0, 44, 0);
      }
      if (on && !el.offsetWidth) on = false;
      const line = this.o.lead(key);
      if (el.dataset.show !== String(on)) {
        el.dataset.show = String(on);
        if (line) line.style.opacity = on ? "1" : "0";
      }
      if (!on) continue;
      v.project(this.camera);
      const x = ((v.x + 1) / 2) * size.w;
      const y = ((1 - v.y) / 2) * size.h;
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const [dx, dy] = (this.wide ? el.dataset.at : (el.dataset.atTall ?? el.dataset.at))!.split(",").map(Number);
      const edge = 10;
      const left = Math.min(size.w - w - edge, Math.max(edge, x + dx - w / 2));
      const top = Math.min(size.h - h - (this.wide ? 90 : 128), Math.max(this.wide ? 70 : 60, y + dy - h / 2));
      el.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
      if (line) {
        // From the nearest edge of the tag to the spot.
        line.setAttribute("x1", Math.min(left + w - 8, Math.max(left + 8, x)).toFixed(1));
        line.setAttribute("y1", Math.min(top + h, Math.max(top, y)).toFixed(1));
        line.setAttribute("x2", x.toFixed(1));
        line.setAttribute("y2", y.toFixed(1));
      }
    }
  }

  /** Sideways drags turn the model; on touch, upright swipes stay with the page. */
  private drag() {
    const el = this.o.canvas;
    const signal = this.off.signal;
    let x = 0;
    let y = 0;
    let t = 0;
    let x0 = 0;
    let y0 = 0;
    el.addEventListener("pointerdown", (e) => {
      if (!this.canTurn() || e.button) return;
      this.turn.held = true;
      this.turn.vaz = this.turn.vpol = 0;
      [x, y, t] = [e.clientX, e.clientY, performance.now()];
      [x0, y0] = [x, y];
      el.setPointerCapture(e.pointerId);
    }, { signal });
    el.addEventListener("pointermove", (e) => {
      if (!this.turn.held) return;
      const dx = (e.clientX - x) * 0.0052;
      const dy = e.pointerType === "touch" ? 0 : (e.clientY - y) * 0.0036;
      const n = performance.now();
      const s = Math.max(0.008, (n - t) / 1000);
      this.turn.az -= dx;
      this.turn.pol = Math.min(0.6, Math.max(-0.7, this.turn.pol - dy));
      this.turn.vaz = lerp(this.turn.vaz, -dx / s, 0.4);
      [x, y, t] = [e.clientX, e.clientY, n];
      this.dirty = true;
    }, { signal });
    el.addEventListener("pointerup", (e) => {
      if (this.turn.held && Math.hypot(e.clientX - x0, e.clientY - y0) < 6) this.pick(e);
    }, { signal });
    const end = () => { this.turn.held = false; if (this.o.still) this.turn.vaz = 0; };
    el.addEventListener("pointerup", end, { signal });
    el.addEventListener("pointercancel", end, { signal });
  }

  /** A tap on the open home chooses the room under it. */
  private pick(e: PointerEvent) {
    if (this.now.rise < 0.8 || this.now.tower > 0.02 || this.inside) return;
    const r = this.o.canvas.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), this.camera);
    if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.4), this.v)) return;
    const u = this.v.x + 3;
    const v = this.v.z - 3;
    const room = HOMES[this.home].rooms.find((q) => q.rects.some((b) => u > b.u0 && u < b.u1 && v > b.v0 && v < b.v1));
    if (room) this.o.onPick(room.id);
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.off.abort();
    this.watch.disconnect();
    this.resizer.disconnect();
    this.town.dispose();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      for (const mat of [m.material].flat()) mat?.dispose();
    });
    this.sun.shadow.dispose();
    this.renderer.dispose();
  }
}

