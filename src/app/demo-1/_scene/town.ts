import * as THREE from "three";
import type { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { PLACES, type PlaceId } from "@/shared/content";
import { FAR, MELT, meltAway, Bag, INK, random, solidMaterial } from "./build";
import { tree } from "./tower";

/** Metres per map unit. */
const U = 26;
const ROADS_X = [-13.4, -9.6, -5.6, -1.5, 3.2, 8.2, 13.2];
const ROADS_Y = [-13.2, -9.6, -6.9, -2.6, 2.3, 6.8, 11.2, 14.4];
const EDGE = 17;
/** Everything has melted into the paper by this radius, in metres. */
export const REACH = 16.5 * U;
const rim = (x: number, z: number): [number, number] => {
  const r = Math.hypot(x, z);
  return r > REACH ? [(x / r) * REACH, (z / r) * REACH] : [x, z];
};

/** Bends the grid so the streets run like drawn lines, not graph paper. */
export const warp = (x: number, y: number): [number, number] => [
  (x + 0.45 * Math.sin(y * 0.42)) * U,
  (y + 0.4 * Math.sin(x * 0.4)) * U,
];

const ROUTES: Record<PlaceId, [number, number][]> = {
  hospital: [[0, -1.1], [0, -2.6], [3.2, -2.6], [4.5, -2.6]],
  school: [[0, -1.1], [0, -2.6], [-1.5, -2.6], [-1.5, -5.6], [-2.6, -5.6]],
  airport: [[0, 1.4], [0, 2.3], [-5.6, 2.3], [-5.6, 4], [-6.1, 4]],
  it: [[0, -1.1], [0, -2.6], [-1.5, -2.6], [-1.5, -6.9], [2, -6.9]],
  heritage: [[0, 1.4], [0, 2.3], [6.5, 2.3], [6.5, 3.6]],
  park: [[0, -1.1], [0, -2.6], [-5.6, -2.6], [-5.6, -1.5]],
};

function dense(pts: [number, number][]): [number, number][] {
  const out: [number, number][] = [];
  pts.forEach((p, i) => {
    const q = pts[i + 1];
    if (!q) return void out.push(warp(...p));
    const n = Math.max(2, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) * 5));
    for (let k = 0; k < n; k++) out.push(warp(p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n));
  });
  return out;
}

/** Left and right sides of a line of a given width, with mitred corners. */
function sides(pts: [number, number][], width: number) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = (-(b[1] - a[1]) / l) * (width / 2);
    const nz = ((b[0] - a[0]) / l) * (width / 2);
    return [...rim(p[0] + nx, p[1] + nz), ...rim(p[0] - nx, p[1] - nz)];
  });
}

function ribbon(pts: [number, number][], width: number, y: number) {
  const s = sides(pts, width);
  const v: number[] = [];
  for (let i = 0; i < s.length - 1; i++) {
    const [ax, az, bx, bz] = s[i];
    const [cx, cz, dx, dz] = s[i + 1];
    v.push(ax, y, az, cx, y, cz, bx, y, bz, bx, y, bz, cx, y, cz, dx, y, dz);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}

/** Triangles per stretch of a route: its strip and a round joint. */
const STRETCH = 30;

function routeBand(pts: [number, number][], width: number, y: number) {
  const v: number[] = [];
  const r = width / 2;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[i + 1];
    const l = Math.hypot(bx - ax, bz - az) || 1;
    const nx = (-(bz - az) / l) * r;
    const nz = ((bx - ax) / l) * r;
    v.push(ax + nx, y, az + nz, bx + nx, y, bz + nz, ax - nx, y, az - nz, ax - nx, y, az - nz, bx + nx, y, bz + nz, bx - nx, y, bz - nz);
    for (let k = 0; k < 8; k++) {
      const p = (k / 8) * Math.PI * 2;
      const q = ((k + 1) / 8) * Math.PI * 2;
      v.push(bx, y, bz, bx + Math.cos(q) * r, y, bz + Math.sin(q) * r, bx + Math.cos(p) * r, y, bz + Math.sin(p) * r);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  return g;
}

function landmark(id: PlaceId, bag: Bag) {
  const b = (x: number, z: number, w: number, d: number, h: number, color: string = "#ffffff", y = 0, edges = true) =>
    bag.box({ x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + h, z0: z - d / 2, z1: z + d / 2 }, color, edges);
  const base = (w: number, d: number, color: string = INK.paper) =>
    bag.slab({ x0: -w / 2, x1: w / 2, y0: 0, y1: 0.8, z0: -d / 2, z1: d / 2 }, 7, color, true);
  if (id === "hospital") {
    base(74, 70);
    b(0, -4, 50, 17, 22);
    b(0, -4, 17, 46, 30);
    b(0, 26, 26, 8, 7);
    b(0, -4, 10, 3, 1, INK.act, 30);
    b(0, -4, 3, 10, 1.05, INK.act, 30);
    for (const y of [6, 12, 18]) b(0, -4, 50.4, 17.4, 1.6, INK.glass, y, false);
  } else if (id === "school") {
    base(84, 72);
    b(-24, -4, 13, 50, 13);
    b(4, -23, 44, 13, 13);
    b(24, 2, 13, 38, 13);
    b(-24, -24, 13, 13, 27);
    bag.add(new THREE.ConeGeometry(10, 9, 4).rotateY(Math.PI / 4).translate(-24, 31.5, -24), INK.sky);
    bag.slab({ x0: -12, x1: 12, y0: 0.8, y1: 1.2, z0: -10, z1: 26 }, 11, INK.lawn, true);
  } else if (id === "airport") {
    bag.slab({ x0: -44, x1: 44, y0: 0, y1: 0.6, z0: -34, z1: 46 }, 7, INK.paper, true);
    bag.slab({ x0: -58, x1: 58, y0: 0.4, y1: 1, z0: 20, z1: 36 }, 1, "#d6d8d8", true);
    for (let i = -5; i <= 5; i++) b(i * 9.6, 28, 5, 1.1, 0.2, "#ffffff", 1);
    bag.slab({ x0: -30, x1: 30, y0: 0.6, y1: 10, z0: -24, z1: -8 }, 7, "#ffffff", true);
    bag.slab({ x0: -30.3, x1: 30.3, y0: 4, y1: 7, z0: -24.3, z1: -7.7 }, 7, INK.glass);
    b(34, -20, 5, 5, 22);
    b(34, -20, 9, 9, 5, INK.glass, 22);
    // The plane, just off the runway.
    const y = 17;
    const body = new THREE.CapsuleGeometry(2.6, 24, 6, 14).rotateZ(Math.PI / 2 - 0.18).translate(6, y, 28);
    bag.add(body, "#ffffff");
    const wing = new THREE.BoxGeometry(6, 0.7, 34).translate(5, y - 0.6, 28);
    bag.add(wing, INK.sky);
    bag.add(new THREE.BoxGeometry(3.4, 0.6, 12).translate(-7, y - 1.4, 28), INK.sky);
    bag.add(new THREE.BoxGeometry(4, 7, 0.7).translate(-7.4, y + 2, 28), INK.act);
  } else if (id === "it") {
    base(78, 54);
    for (const [x, z, w, h] of [[-22, 2, 19, 46], [2, -6, 19, 62], [25, 4, 18, 36]]) {
      b(x, z, w, 19, h);
      for (let y = 5; y < h - 3; y += 6) b(x, z, w + 0.5, 19.5, 2.8, INK.glass, y, false);
    }
  } else if (id === "heritage") {
    base(78, 66, "#fdf6ee");
    const stone = "#f0c9ad";
    // A curved tower and a stepped hall, kept general on purpose.
    const n = 16;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const w = 21 * (1 - 0.62 * Math.pow(t, 2.6));
      b(12, 0, w, w, 46 / n, stone, 0.8 + (46 * i) / n, i % 5 === 0);
    }
    bag.add(new THREE.CylinderGeometry(6, 6, 3, 24).translate(12, 48.5, 0), stone);
    bag.add(new THREE.SphereGeometry(2.4, 12, 8).translate(12, 51.6, 0), INK.clay);
    b(-12, 0, 22, 22, 12, stone, 0.8);
    for (let i = 0; i < 6; i++) b(-12, 0, 21 - i * 3.2, 21 - i * 3.2, 2, stone, 12.8 + i * 2);
    for (const [x, z] of [[-30, -22], [-30, 22], [31, -23], [31, 23]]) {
      b(x, z, 7, 7, 9, stone, 0.8);
      b(x, z, 4.4, 4.4, 5, stone, 9.8);
    }
  } else {
    bag.slab({ x0: -40, x1: 40, y0: 0, y1: 0.8, z0: -38, z1: 38 }, 22, INK.lawn, true);
    const lake = new THREE.CylinderGeometry(17, 17, 0.6, 40).scale(1.25, 1, 0.8).translate(4, 1, 4);
    bag.add(lake, INK.water);
    const rnd = random(3);
    for (let i = 0; i < 60; i++) {
      const a = rnd() * 6.283;
      const r = 24 + rnd() * 12;
      tree(bag, Math.cos(a) * r * 1.02 + 1, 0.8, Math.sin(a) * r * 0.92 + 1, 8 + rnd() * 6, rnd() > 0.5 ? INK.leaf : "#bcdabf");
    }
  }
}

export class Town {
  readonly group = new THREE.Group();
  /** Where each place's label hangs. */
  readonly anchors = new Map<PlaceId, THREE.Vector3>();
  private rings: { g: THREE.Group; delay: number }[] = [];
  private flat: THREE.Group;
  private streets: [number, number][][];
  private cars: THREE.InstancedMesh;
  private traffic: { street: number; at: number; speed: number }[] = [];
  private route: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private routes = new Map<PlaceId, THREE.BufferGeometry>();

  constructor(lines: LineMaterial, faint: LineMaterial, solid = solidMaterial()) {
    const roads = new Bag();
    const paths: [number, number][][] = [
      ...ROADS_X.map((x) => dense([[x, -EDGE], [x, EDGE]])),
      ...ROADS_Y.map((y) => dense([[-EDGE, y], [EDGE, y]])),
    ];
    this.streets = paths.map((p) => p.filter(([x, z]) => Math.hypot(x, z) < REACH - 4));
    paths.push(dense([[0, 1.3], [0, 2.3]]), dense([[0, -1.2], [0, -2.6]]));
    paths.forEach((p, i) => {
      const w = i < ROADS_X.length + ROADS_Y.length ? 11 : 6;
      roads.add(ribbon(p, w, 0.3), "#ffffff");
      const s = sides(p, w);
      for (let k = 0; k < s.length - 1; k++) {
        roads.line(s[k][0], 0.2, s[k][1], s[k + 1][0], 0.2, s[k + 1][1]);
        roads.line(s[k][2], 0.2, s[k][3], s[k + 1][2], 0.2, s[k + 1][3]);
      }
    });
    // A river along the east side.
    const river: [number, number][] = [];
    for (let i = 0; i <= 50; i++) {
      const y = -17 + (34 * i) / 50;
      river.push([(10.7 + 0.7 * Math.sin(y * 0.5 + 1)) * U, y * U]);
    }
    roads.add(ribbon(river, 46, 0.12), INK.water);
    this.flat = roads.group(solid, faint);
    this.flat.children[0].castShadow = false;
    this.group.add(this.flat);

    const rnd = random(42);
    const bags = Array.from({ length: 6 }, () => new Bag());
    const green = Array.from({ length: 6 }, () => new Bag());
    const xs = [-EDGE, ...ROADS_X, EDGE];
    const ys = [-EDGE, ...ROADS_Y, EDGE];
    for (let i = 0; i < xs.length - 1; i++)
      for (let j = 0; j < ys.length - 1; j++) {
        const w = xs[i + 1] - xs[i] - 0.5;
        const h = ys[j + 1] - ys[j] - 0.5;
        const nx = Math.max(1, Math.round(w / 0.92));
        const ny = Math.max(1, Math.round(h / 0.92));
        for (let a = 0; a < nx; a++)
          for (let b = 0; b < ny; b++) {
            const mx = xs[i] + 0.25 + ((a + 0.5) * w) / nx;
            const my = ys[j] + 0.25 + ((b + 0.5) * h) / ny;
            if (Math.hypot(mx, my) < 2.05 || PLACES.some((p) => Math.abs(p.x - mx) < 2 && Math.abs(p.y - my) < 1.85)) continue;
            const [x, z] = warp(mx, my);
            if (Math.abs(x / U - 10.7 - 0.7 * Math.sin((z / U) * 0.5 + 1)) < 1.5) continue;
            if (Math.hypot(x, z) > REACH - 15 || Math.hypot(mx - 0.7, my - 8.9) < 2.1) continue;
            const ring = Math.min(5, Math.floor(Math.hypot(mx, my) / 2.3));
            if (rnd() < 0.2) {
              for (let k = 0; k < 4; k++) tree(green[ring], x + (rnd() - 0.5) * 16, 0, z + (rnd() - 0.5) * 16, 8 + rnd() * 5, rnd() > 0.5 ? INK.leaf : "#bcdabf");
              continue;
            }
            const bw = 11 + rnd() * 8;
            const bd = 11 + rnd() * 8;
            const bh = 6 + Math.pow(rnd(), 2) * 26;
            bags[ring].box({ x0: x - bw / 2, x1: x + bw / 2, y0: 0, y1: bh, z0: z - bd / 2, z1: z + bd / 2 }, INK.paper, true);
            if (rnd() > 0.6) bags[ring].box({ x0: x - bw / 4, x1: x + bw / 5, y0: bh, y1: bh + 3, z0: z - bd / 4, z1: z + bd / 5 }, INK.paper, true);
          }
      }
    bags.forEach((bag, i) => {
      const g = new THREE.Group();
      g.add(bag.group(solid, faint), green[i].group(solid, faint));
      this.rings.push({ g, delay: i * 0.07 });
      this.group.add(g);
    });
    PLACES.forEach((p, i) => {
      const bag = new Bag();
      landmark(p.id, bag);
      const g = bag.group(solid, lines);
      const [x, z] = warp(p.x, p.y);
      g.position.set(x, 0, z);
      this.anchors.set(p.id, new THREE.Vector3(x, p.id === "it" ? 72 : p.id === "heritage" ? 62 : p.id === "park" ? 20 : 40, z));
      this.rings.push({ g, delay: 0.25 + i * 0.06 });
      this.group.add(g);
      this.routes.set(p.id, routeBand(dense(ROUTES[p.id]), 6, 0.9));
    });
    this.route = new THREE.Mesh(this.routes.get("hospital"), new THREE.MeshBasicMaterial({ color: INK.act, side: THREE.DoubleSide }));
    this.route.visible = false;
    this.group.add(this.route);
    const colors = [INK.act, INK.line, "#ffffff", "#f2b84b", INK.ink];
    this.cars = new THREE.InstancedMesh(new THREE.BoxGeometry(5.6, 2.6, 2.8).translate(0, 1.9, 0), meltAway(new THREE.MeshLambertMaterial(), MELT - 40, FAR - 60), 64);
    for (let i = 0; i < 64; i++) {
      this.traffic.push({ street: i % this.streets.length, at: rnd(), speed: (0.012 + rnd() * 0.014) * (i % 2 ? 1 : -1) });
      this.cars.setColorAt(i, new THREE.Color(colors[i % colors.length]));
    }
    this.cars.frustumCulled = false;
    this.group.add(this.cars);
    this.move(0);
    this.set(0);
  }

  /** Drives the cars, each on its own side of the road. */
  move(dt: number) {
    const m = new THREE.Matrix4();
    this.traffic.forEach((c, i) => {
      c.at = (c.at + c.speed * dt + 1) % 1;
      const s = this.streets[c.street];
      const f = c.at * (s.length - 1.001);
      const k = Math.floor(f);
      const [a, b] = [s[k], s[k + 1]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [dx, dz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      const side = c.speed > 0 ? -2.6 : 2.6;
      m.makeRotationY(Math.atan2(-dz, dx)).setPosition(a[0] + dx * l * (f - k) - dz * side, 0.3, a[1] + dz * l * (f - k) + dx * side);
      this.cars.setMatrixAt(i, m);
    });
    this.cars.instanceMatrix.needsUpdate = true;
  }

  set(t: number) {
    this.group.visible = t > 0.001;
    this.flat.visible = t > 0.25;
    this.cars.visible = t > 0.7;
    for (const { g, delay } of this.rings) {
      const c = Math.min(1, Math.max(0, (t - delay) / 0.4));
      const s = 1 - Math.pow(1 - c, 3);
      g.visible = s > 0.003;
      g.scale.y = Math.max(0.003, s);
    }
  }

  /** Draws the way to a place, `t` from 0 to 1. */
  setRoute(id: PlaceId | null, t: number) {
    this.route.visible = !!id && t > 0;
    if (!id) return;
    const g = this.routes.get(id)!;
    this.route.geometry = g;
    const quads = g.attributes.position.count / STRETCH;
    g.setDrawRange(0, Math.ceil(quads * t) * STRETCH);
  }

  dispose() {
    this.routes.forEach((g) => g.dispose());
  }
}
