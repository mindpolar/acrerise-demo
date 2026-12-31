import * as THREE from "three";
import { balconyFor, CORE_HALF, type HomeId } from "@/shared/building";
import { Bag, INK, lineMaterial, random, roundedRect, solidMaterial } from "./build";
import { FURNITURE } from "./furniture";
import { outline, planParts } from "./plan";

const TOP = 2.6;
const TONES = {
  linen: INK.linen, white: "#ffffff", oak: INK.oak, blue: "#7d8a96", sky: INK.sky, clay: INK.clay, leaf: INK.leaf, rug: INK.rug, stone: INK.stone,
} as const;

/** One furnished home with its lid off. `rise` 0 is the drawing, 1 the finished model. */
export class HomeModel {
  readonly group = new THREE.Group();
  private walls = new THREE.Group();
  private things: THREE.Group;
  private floor: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
  private glass: THREE.MeshLambertMaterial;
  private doorLines: THREE.Object3D;
  /** Furniture fades in over its drawing. */
  private cloth = solidMaterial();

  constructor(id: HomeId, private lines = lineMaterial(INK.line, 1.4), private solid = solidMaterial()) {
    const { solids, glazing, doors } = planParts(id);
    this.cloth.transparent = true;
    // Home coordinates to the world, for the home at turn 0.
    this.group.position.set(-CORE_HALF, 0, CORE_HALF);

    const wall = new Bag();
    const cap = new Bag();
    for (const s of solids) {
      // No white top under the black one: while the walls are flat the two would flicker through each other.
      wall.sides({ x0: s.x0, x1: s.x1, y0: 0, y1: TOP, z0: s.y0, z1: s.y1 }, INK.wall);
      cap.add(new THREE.PlaneGeometry(s.x1 - s.x0, s.y1 - s.y0).rotateX(-Math.PI / 2).translate((s.x0 + s.x1) / 2, TOP, (s.y0 + s.y1) / 2), INK.line);
    }
    const o = outline(solids);
    for (const [a, b, c, d] of o.segs) wall.line(a, TOP, b, c, TOP, d).line(a, 0, b, c, 0, d);
    for (const [x, y] of o.corners) wall.line(x, 0, y, x, TOP, y);
    const glassBag = new Bag();
    for (const { box: g, along, full } of glazing) {
      const sill = full ? 0.06 : 0.5;
      const b = { x0: g.x0, x1: g.x1, z0: g.y0, z1: g.y1 };
      wall.box({ ...b, y0: 0, y1: sill }, INK.wall);
      wall.boxEdges({ ...b, y0: sill, y1: sill }).boxEdges({ ...b, y0: TOP, y1: TOP });
      const mid = { ...b };
      if (along === "u") mid.z0 = mid.z1 = (b.z0 + b.z1) / 2;
      else mid.x0 = mid.x1 = (b.x0 + b.x1) / 2;
      wall.line(mid.x0, TOP, mid.z0, mid.x1, TOP, mid.z1);
      // Mullions
      const len = along === "u" ? b.x1 - b.x0 : b.z1 - b.z0;
      const parts = Math.max(2, Math.round(len / 1.1));
      for (let i = 1; i < parts; i++) {
        const x = along === "u" ? b.x0 + (len * i) / parts : mid.x0;
        const z = along === "u" ? mid.z0 : b.z0 + (len * i) / parts;
        wall.line(x, sill, z, x, TOP, z);
      }
      const p = 0.015;
      glassBag.box({ x0: mid.x0 - (along === "v" ? p : 0), x1: mid.x1 + (along === "v" ? p : 0), y0: sill, y1: TOP, z0: mid.z0 - (along === "u" ? p : 0), z1: mid.z1 + (along === "u" ? p : 0) }, INK.glass);
    }
    this.walls.add(wall.group(this.solid, this.lines), cap.group(this.solid, this.lines));
    this.glass = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.38, depthWrite: false });
    const glassMesh = new THREE.Mesh(glassBag.geometry()!, this.glass);
    glassMesh.renderOrder = 2;
    this.walls.add(glassMesh);

    // Door leaves stand open; the swing stays drawn on the floor.
    const leaf = new Bag();
    const swing = new Bag();
    for (const d of doors) {
      const [hx, hz] = d.hinge;
      const [ox, oz] = d.open;
      const t = 0.025;
      leaf.box({ x0: Math.min(hx, ox) - t, x1: Math.max(hx, ox) + t, y0: 0.01, y1: 2.1, z0: Math.min(hz, oz) - t, z1: Math.max(hz, oz) + t }, INK.oak, true);
      const a0 = Math.atan2(oz - hz, ox - hx);
      let a1 = Math.atan2(d.end[1] - hz, d.end[0] - hx);
      if (a1 - a0 > Math.PI) a1 -= 2 * Math.PI;
      if (a0 - a1 > Math.PI) a1 += 2 * Math.PI;
      for (let i = 0; i < 12; i++) {
        const p = a0 + ((a1 - a0) * i) / 12;
        const q = a0 + ((a1 - a0) * (i + 1)) / 12;
        swing.line(hx + Math.cos(p) * d.r, 0.02, hz + Math.sin(p) * d.r, hx + Math.cos(q) * d.r, 0.02, hz + Math.sin(q) * d.r);
      }
    }
    this.walls.add(leaf.group(this.solid, this.lines));
    this.doorLines = swing.group(this.solid, this.lines);

    const things = new Bag();
    for (const p of FURNITURE[id]) {
      const box = { x0: p.u - p.w / 2, x1: p.u + p.w / 2, y0: p.y0, y1: p.y1, z0: p.v - p.d / 2, z1: p.v + p.d / 2 };
      if (p.round) {
        if (p.tone === "leaf") {
          const g = new THREE.IcosahedronGeometry(p.w / 2, 2);
          g.scale(1, (p.y1 - p.y0) / p.w, 1).translate(p.u, (p.y0 + p.y1) / 2, p.v);
          things.add(g, TONES.leaf);
        } else {
          const g = new THREE.CylinderGeometry(p.w / 2, p.w / 2.6, p.y1 - p.y0, 20);
          things.add(g.translate(p.u, (p.y0 + p.y1) / 2, p.v), TONES[p.tone]);
        }
        things.loop(roundedRect(p.w, p.d, p.w / 2), p.u, p.v, p.tone === "leaf" ? (p.y0 + p.y1) / 2 : p.y1);
      } else {
        const h = p.y1 - p.y0;
        things.slab(box, p.r ?? 0.02, TONES[p.tone], false, h > 0.12 ? Math.min(0.03, (p.r ?? 0.02) * 0.6) : 0);
        if (!p.hidden) things.loop(roundedRect(p.w, p.d, p.r ?? 0), p.u, p.v, p.y1 + 0.004);
      }
    }
    this.things = things.group(this.cloth, this.lines);
    this.things.children[0].renderOrder = 1;

    // Pale boards, drawn as a slab just under the walls, and the balcony.
    const fl = new Bag();
    const boards = 40;
    const tint = random(7);
    for (let i = 0; i < boards; i++) {
      const c = new THREE.Color(INK.floor).offsetHSL(0, 0, (tint() - 0.5) * 0.035);
      fl.box({ x0: 0, x1: 12, y0: -0.12, y1: 0, z0: (9 * i) / boards, z1: (9 * (i + 1)) / boards }, `#${c.getHexString()}`);
    }
    const b = balconyFor(15);
    const bal = { x0: b.u0, x1: b.u1, z0: b.v0 + 0.12, z1: b.v1 };
    fl.slab({ ...bal, y0: -0.2, y1: -0.02 }, 0.6, "#f6f6f4");
    this.floor = new THREE.Mesh(fl.geometry()!, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0 }));
    this.floor.receiveShadow = true;
    const rail = new Bag();
    const pts = roundedRect(bal.x1 - bal.x0, bal.z1 - bal.z0, 0.6, 8);
    const [cx, cz] = [(bal.x0 + bal.x1) / 2, (bal.z0 + bal.z1) / 2];
    rail.loop(pts, cx, cz, 0).loop(pts, cx, cz, 1.05);
    for (let i = 0; i <= 22; i++) {
      const x = bal.x0 + 0.6 + ((bal.x1 - bal.x0 - 1.2) * i) / 22;
      rail.line(x, 0, bal.z1, x, 1.05, bal.z1);
    }
    for (let i = 0; i <= 4; i++) {
      const z = bal.z0 + 0.6 + ((bal.z1 - bal.z0 - 1.2) * i) / 4;
      rail.line(bal.x0, 0, z, bal.x0, 1.05, z).line(bal.x1, 0, z, bal.x1, 1.05, z);
    }
    this.walls.add(rail.group(this.solid, this.lines));
    this.group.add(this.floor, this.walls, this.things, this.doorLines);
    this.set(0, 0);
  }

  /** @param walls how far the walls have grown  @param life floor, furniture and light */
  set(walls: number, life: number) {
    this.walls.scale.y = Math.max(0.006, walls);
    this.things.scale.y = Math.max(0.02, life);
    this.cloth.opacity = Math.min(1, life * 7);
    this.things.children[0].visible = life > 0.002;
    this.floor.material.opacity = Math.min(1, life * 1.3);
    this.floor.material.depthWrite = life > 0.5;
    this.floor.visible = life > 0.002;
  }
}
