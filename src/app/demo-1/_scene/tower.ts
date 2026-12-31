import * as THREE from "three";
import { balconyFor, CORE_HALF, FLOOR_COUNT, FLOOR_HEIGHT, GARDEN_FLOOR, HOMES, HOMES_ON_FLOOR, toWorld } from "@/shared/building";
import { Bag, INK, random, roundedRect, solidMaterial } from "./build";
import { outline, type Box2 } from "./plan";
import type { LineMaterial } from "three/addons/lines/LineMaterial.js";

/** The floor the visitor's home is on. Its floor level is y = 0 in the scene. */
export const HOME_FLOOR = 15;
export const GROUND_Y = -(HOME_FLOOR - 1) * FLOOR_HEIGHT - 0.3;
const WALL_TOP = FLOOR_HEIGHT - 0.3;
const WARM = "#ffb27a";

const turnMatrix = (turn: number) =>
  new THREE.Matrix4().makeRotationY((turn * Math.PI) / 2).multiply(new THREE.Matrix4().makeTranslation(-CORE_HALF, 0, CORE_HALF));

/** A thin upright band that follows a loop, seen from both sides. */
function fence(bag: Bag, pts: [number, number][], cx: number, cz: number, y0: number, y1: number, color: string) {
  const v: number[] = [];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    const a = [p[0] + cx, y0, p[1] + cz], b = [q[0] + cx, y0, q[1] + cz], c = [q[0] + cx, y1, q[1] + cz], d = [p[0] + cx, y1, p[1] + cz];
    v.push(...a, ...b, ...c, ...a, ...c, ...d, ...a, ...c, ...b, ...a, ...d, ...c);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  bag.add(g, color);
}

function footprint(): Box2[] {
  const boxes: Box2[] = [{ x0: -CORE_HALF, x1: CORE_HALF, y0: -CORE_HALF, y1: CORE_HALF }];
  for (let t = 0; t < 4; t++) {
    const a = toWorld(0, 0, t);
    const b = toWorld(12, 9, t);
    boxes.push({ x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), y0: Math.min(a.z, b.z), y1: Math.max(a.z, b.z) });
  }
  return boxes;
}

export function tree(bag: Bag, x: number, y: number, z: number, h: number, color: string = INK.leaf) {
  const trunk = new THREE.CylinderGeometry(h * 0.025, h * 0.035, h * 0.5, 6).translate(x, y + h * 0.25, z);
  bag.add(trunk, "#c9b199");
  const g = new THREE.IcosahedronGeometry(h * 0.3, 1).scale(1, 1.1, 1).translate(x, y + h * 0.66, z);
  bag.add(g, color);
  bag.add(new THREE.IcosahedronGeometry(h * 0.2, 1).translate(x + h * 0.17, y + h * 0.5, z + h * 0.08), color);
}

function slabs(bag: Bag) {
  const fp = footprint();
  for (const b of fp) bag.box({ x0: b.x0 - 0.12, x1: b.x1 + 0.12, y0: -0.3, y1: 0, z0: b.y0 - 0.12, z1: b.y1 + 0.12 }, INK.wall);
  const grown = fp.map((b) => ({ x0: b.x0 - 0.12, x1: b.x1 + 0.12, y0: b.y0 - 0.12, y1: b.y1 + 0.12 }));
  for (const [a, b, c, d] of outline(grown).segs) bag.line(a, 0, b, c, 0, d).line(a, -0.3, b, c, -0.3, d);
}

/** One storey: the outer walls, glazing and balconies of the given homes. */
function storey(floor: number, turns: number[], glass: string, withSlab: boolean, lines: LineMaterial, solid: THREE.Material) {
  const bag = new Bag();
  if (withSlab) {
    slabs(bag);
    bag.box({ x0: -CORE_HALF, x1: CORE_HALF, y0: 0, y1: WALL_TOP, z0: -CORE_HALF, z1: CORE_HALF }, INK.wall);
  }
  const shade = random(floor * 31 + turns.length);
  for (const turn of turns) {
    bag.matrix = turnMatrix(turn);
    HOMES[HOMES_ON_FLOOR[turn]].walls.forEach((w, i) => {
      if (!w.outer || i === 0) return;
      const alongU = w.a[1] === w.b[1];
      const min = !alongU && w.a[0] === 0 ? 6 : 0;
      const max = alongU ? 12 : 9;
      const at = alongU ? w.a[1] : w.a[0];
      const out = at === 0 ? -1 : 1;
      const box = (from: number, to: number, y0: number, y1: number, color: string, inset = 0) =>
        bag.box(
          alongU
            ? { x0: from, x1: to, y0, y1, z0: at - 0.24 + inset, z1: at }
            : out > 0
              ? { x0: at - 0.24, x1: at - inset, y0, y1, z0: from, z1: to }
              : { x0: at + inset, x1: at + 0.24, y0, y1, z0: from, z1: to },
          color,
        );
      const line = (p: number, y0: number, q: number, y1: number) => {
        const f = at + out * 0.01;
        if (alongU) bag.line(p, y0, f, q, y1, f);
        else bag.line(f, y0, p, f, y1, q);
      };
      let from = min;
      for (const o of w.openings) {
        if (o.from < min) continue;
        const wide = o.to - o.from > 3;
        const sill = wide ? 0.06 : 0.55;
        const head = 2.5;
        box(from, o.from, 0, WALL_TOP, INK.wall);
        box(o.from, o.to, 0, sill, INK.wall);
        box(o.from, o.to, head, WALL_TOP, INK.wall);
        const c = new THREE.Color(glass).offsetHSL(0, 0, (shade() - 0.5) * 0.07);
        box(o.from, o.to, sill, head, `#${c.getHexString()}`, 0.12);
        line(o.from, sill, o.to, sill);
        line(o.from, head, o.to, head);
        const parts = Math.max(2, Math.round((o.to - o.from) / 1.4));
        for (let k = 0; k <= parts; k++) {
          const p = o.from + ((o.to - o.from) * k) / parts;
          line(p, sill, p, head);
        }
        from = o.to;
      }
      box(from, max, 0, WALL_TOP, INK.wall);
      line(min, 0, min, WALL_TOP);
      line(max, 0, max, WALL_TOP);
    });
    const b = balconyFor(floor);
    const [w, d] = [b.u1 - b.u0, b.v1 - b.v0 + 0.3];
    const [cx, cz] = [(b.u0 + b.u1) / 2, (b.v0 + b.v1) / 2];
    const pts = roundedRect(w, d, 0.8, 5);
    const s = { x0: b.u0, x1: b.u1, z0: b.v0 - 0.15, z1: b.v1 + 0.15 };
    bag.slab({ ...s, y0: -0.26, y1: 0 }, 0.8, INK.wall, true);
    bag.slab({ ...s, y0: -0.32, y1: -0.265 }, 0.8, INK.clay);
    fence(bag, pts, cx, cz, 0.05, 1.05, "#e9ebea");
    bag.loop(pts, cx, cz, 1.05);
    bag.matrix = null;
  }
  return bag.group(solid, lines);
}

function garden(lines: LineMaterial, solid: THREE.Material) {
  const bag = new Bag();
  slabs(bag);
  bag.box({ x0: -CORE_HALF, x1: CORE_HALF, y0: 0, y1: WALL_TOP, z0: -CORE_HALF, z1: CORE_HALF }, INK.wall);
  const rnd = random(5);
  for (let t = 0; t < 4; t++) {
    bag.matrix = turnMatrix(t);
    for (const [u, v] of [[0.4, 8.6], [6, 8.6], [11.6, 8.6], [11.6, 4.4], [11.6, 0.4]])
      bag.box({ x0: u - 0.2, x1: u + 0.2, y0: 0, y1: WALL_TOP, z0: v - 0.2, z1: v + 0.2 }, INK.wall, true);
    bag.slab({ x0: 1, x1: 11, y0: 0, y1: 0.35, z0: 6.6, z1: 8.3 }, 0.6, INK.lawn, true);
    for (let i = 0; i < 9; i++) tree(bag, 1.6 + i * 1.12, 0.3, 7.1 + rnd() * 0.9, 1.7 + rnd() * 0.8);
    for (let i = 0; i < 4; i++) tree(bag, 9 + rnd() * 2, 0, 1 + i * 1.3, 1.6 + rnd());
    bag.matrix = null;
  }
  return bag.group(solid, lines);
}

function roof(lines: LineMaterial, solid: THREE.Material) {
  const bag = new Bag();
  slabs(bag);
  const pts = (b: Box2): [number, number][] => [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]];
  bag.box({ x0: -CORE_HALF, x1: CORE_HALF, y0: 0, y1: 5.2, z0: -CORE_HALF, z1: CORE_HALF }, INK.wall, true);
  for (let t = 0; t < 4; t++) {
    bag.matrix = turnMatrix(t);
    fence(bag, pts({ x0: 0, x1: 12, y0: 0.1, y1: 9 }), 0, 0, 0, 1.1, "#e9ebea");
    bag.line(0, 1.1, 9, 12, 1.1, 9).line(12, 1.1, 9, 12, 1.1, 0);
    // A light frame over the outer corner of each home.
    for (const [u, v] of [[5, 8.8], [11.8, 8.8], [11.8, 2]]) bag.box({ x0: u - 0.14, x1: u + 0.14, y0: 0, y1: 3.8, z0: v - 0.14, z1: v + 0.14 }, INK.wall);
    bag.box({ x0: 4.8, x1: 12, y0: 3.8, y1: 4.05, z0: 8.6, z1: 9 }, INK.wall, true);
    bag.box({ x0: 11.6, x1: 12, y0: 3.8, y1: 4.05, z0: 1.8, z1: 8.6 }, INK.wall, true);
    for (let i = 0; i < 7; i++) bag.box({ x0: 5 + i * 0.95, x1: 5.12 + i * 0.95, y0: 3.86, y1: 4, z0: 4.5, z1: 8.6 }, INK.wall);
    bag.slab({ x0: 1, x1: 4.2, y0: 0, y1: 0.4, z0: 4, z1: 8 }, 0.6, INK.lawn, true);
    tree(bag, 2, 0.4, 5.2, 2.4);
    tree(bag, 3.2, 0.4, 7, 2.9);
    bag.matrix = null;
  }
  return bag.group(solid, lines);
}

/** Lawn, pool, paths and trees at the foot of the tower. */
function plot(lines: LineMaterial, solid: THREE.Material) {
  const bag = new Bag();
  bag.slab({ x0: -34, x1: 34, y0: -0.1, y1: 0.06, z0: -32, z1: 38 }, 9, INK.lawn, false);
  bag.loop(roundedRect(68, 70, 9), 0, 3, 0.08);
  bag.slab({ x0: -17, x1: 17, y0: 0, y1: 0.16, z0: -17, z1: 17 }, 3, "#ffffff", true);
  bag.slab({ x0: -8, x1: 20, y0: 0, y1: 0.2, z0: 20, z1: 31 }, 4, "#ffffff", true);
  bag.slab({ x0: -5, x1: 17, y0: 0.1, y1: 0.24, z0: 22.4, z1: 28.6 }, 3, INK.water, true);
  bag.slab({ x0: 17, x1: 34, y0: 0, y1: 0.14, z0: -4, z1: 3 }, 0.4, "#ffffff", true);
  for (let i = 0; i < 6; i++) bag.box({ x0: -4 + i * 3.6, x1: -2 + i * 3.6, y0: 0.2, y1: 0.55, z0: 29.4, z1: 30.2 }, i % 2 ? INK.linen : INK.clay, false);
  const rnd = random(11);
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * Math.PI * 2;
    const x = Math.cos(a) * (28 + rnd() * 5) * 0.95;
    const z = 3 + Math.sin(a) * (29 + rnd() * 5);
    if (x > 14 && z > -7 && z < 6) continue;
    if (z > 18 && x > -10 && x < 22 && rnd() > 0.35) continue;
    tree(bag, x, 0, z, 4 + rnd() * 4.5, rnd() > 0.5 ? INK.leaf : "#bcdabf");
  }
  for (const [x, z] of [[-13, 21], [-16, 26], [-12, 30], [23, 24], [25, 30], [22, 17], [-22, 14], [-24, 20], [21, -14], [-21, -8]]) tree(bag, x, 0, z, 6 + rnd() * 3);
  return bag.group(solid, lines);
}

const ease = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - c, 3);
};

export class Tower {
  readonly group = new THREE.Group();
  readonly plot: THREE.Group;
  groundY = -0.3;
  private floors: THREE.Group[] = [];
  private shell: THREE.Group;
  private roof: THREE.Group;

  constructor(lines: LineMaterial, solid = solidMaterial()) {
    const all = [0, 1, 2, 3];
    const odd = storey(1, all, INK.glass, true, lines, solid);
    const even = storey(2, all, INK.glass, true, lines, solid);
    for (let i = 1; i <= FLOOR_COUNT; i++) {
      const g =
        i === GARDEN_FLOOR ? garden(lines, solid)
        : i === HOME_FLOOR ? storey(i, [1, 2, 3], INK.glass, true, lines, solid)
        : (i % 2 ? odd : even).clone();
      this.floors[i] = g;
      this.group.add(g);
    }
    this.shell = storey(HOME_FLOOR, [0], WARM, false, lines, solid);
    this.roof = roof(lines, solid);
    this.plot = plot(lines, solid);
    this.group.add(this.shell, this.roof, this.plot);
    this.set(0);
  }

  /** Grows every storey outward from the home's own floor. */
  set(t: number) {
    const top = FLOOR_COUNT - HOME_FLOOR;
    const grown = (i: number) => {
      const up = i >= HOME_FLOOR;
      const delay = (Math.abs(i - HOME_FLOOR) / (up ? top : HOME_FLOOR - 1)) * 0.68;
      return ease((t - delay) / 0.32);
    };
    const place = (g: THREE.Group, y: number, s: number) => {
      g.visible = s > 0.004;
      g.position.y = y;
      g.scale.y = Math.max(0.004, s);
    };
    this.group.visible = t > 0.001;
    let y = 0;
    for (let i = HOME_FLOOR; i <= FLOOR_COUNT; i++) {
      const s = grown(i);
      place(this.floors[i], y, s);
      y += i === HOME_FLOOR ? FLOOR_HEIGHT : FLOOR_HEIGHT * s;
    }
    place(this.shell, 0, grown(HOME_FLOOR));
    place(this.roof, y, ease((t - 0.8) / 0.2));
    y = 0;
    for (let i = HOME_FLOOR - 1; i >= 1; i--) {
      const s = grown(i);
      y -= FLOOR_HEIGHT * s;
      place(this.floors[i], y, s);
    }
    this.groundY = y - 0.3;
    this.plot.position.y = this.groundY;
    const p = ease((t - 0.55) / 0.45);
    this.plot.visible = p > 0.004;
    this.plot.scale.set(0.6 + 0.4 * p, Math.max(0.004, p), 0.6 + 0.4 * p);
  }

  /** True once the storey above covers the open home. */
  static closed(t: number) {
    return t > 0.2;
  }
}
