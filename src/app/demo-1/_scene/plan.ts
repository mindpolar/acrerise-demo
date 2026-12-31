import { HOMES, WALL_THICKNESS, type HomeId, type Wall } from "@/shared/building";

/** A rectangle on the floor, in home coordinates (metres). */
export type Box2 = { x0: number; x1: number; y0: number; y1: number };
export type Seg = [number, number, number, number];
export type Door = { hinge: [number, number]; end: [number, number]; open: [number, number]; r: number; sweep: 0 | 1 };
export type Glazing = { box: Box2; along: "u" | "v"; full: boolean };

const isAlongU = (w: Wall) => w.a[1] === w.b[1];

function boxOn(w: Wall, from: number, to: number, t: number): Box2 {
  return isAlongU(w)
    ? { x0: w.a[0] + from, x1: w.a[0] + to, y0: w.a[1] - t / 2, y1: w.a[1] + t / 2 }
    : { x0: w.a[0] - t / 2, x1: w.a[0] + t / 2, y0: w.a[1] + from, y1: w.a[1] + to };
}

const thickness = (w: Wall) => (w.outer ? WALL_THICKNESS.outer : WALL_THICKNESS.inner);
const length = (w: Wall) => Math.abs(w.b[0] - w.a[0]) + Math.abs(w.b[1] - w.a[1]);

/** Splits every wall of a home into solid pieces, glazing and doors. */
export function planParts(id: HomeId) {
  const solids: Box2[] = [];
  const glazing: Glazing[] = [];
  const doors: Door[] = [];
  for (const w of HOMES[id].walls) {
    const t = thickness(w);
    const len = length(w);
    let at = -t / 2;
    for (const o of w.openings) {
      if (o.from > at) solids.push(boxOn(w, at, o.from, t));
      at = o.to;
      if (o.kind === "window") {
        glazing.push({ box: boxOn(w, o.from, o.to, t), along: isAlongU(w) ? "u" : "v", full: o.to - o.from > 3 });
      }
      if (o.kind === "door") {
        const r = o.to - o.from;
        // The front door opens inward; the others open into the room beyond.
        if (isAlongU(w)) {
          const v = w.a[1];
          doors.push({ hinge: [w.a[0] + o.from, v], end: [w.a[0] + o.to, v], open: [w.a[0] + o.from, v + (v === 2.2 ? -r : r)], r, sweep: v === 2.2 ? 1 : 0 });
        } else {
          const u = w.a[0];
          doors.push({ hinge: [u, w.a[1] + o.to], end: [u, w.a[1] + o.from], open: [u + r, w.a[1] + o.to], r, sweep: 0 });
        }
      }
    }
    if (len + t / 2 > at) solids.push(boxOn(w, at, len + t / 2, t));
  }
  return { solids, glazing, doors };
}

/** The outline of a union of rectangles, as straight segments, plus its corners. */
export function outline(boxes: Box2[]): { segs: Seg[]; corners: [number, number][] } {
  const round = (n: number) => Math.round(n * 1000) / 1000;
  const uniq = (a: number[]) => [...new Set(a.map(round))].sort((p, q) => p - q);
  const xs = uniq(boxes.flatMap((b) => [b.x0, b.x1]));
  const ys = uniq(boxes.flatMap((b) => [b.y0, b.y1]));
  const filled = (i: number, j: number) => {
    if (i < 0 || j < 0 || i >= xs.length - 1 || j >= ys.length - 1) return false;
    const x = (xs[i] + xs[i + 1]) / 2;
    const y = (ys[j] + ys[j + 1]) / 2;
    return boxes.some((b) => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1);
  };
  const segs: Seg[] = [];
  const count = new Map<string, number>();
  const push = (s: Seg) => {
    segs.push(s);
    for (const k of [`${s[0]},${s[1]}`, `${s[2]},${s[3]}`]) count.set(k, (count.get(k) ?? 0) + 1);
  };
  // `side` keeps edges with the solid on opposite sides from being joined.
  for (let j = 0; j < ys.length; j++) {
    let start = -1;
    let side = 0;
    for (let i = 0; i <= xs.length - 1; i++) {
      const up = filled(i, j - 1);
      const s = up !== filled(i, j) ? (up ? 1 : 2) : 0;
      if (s !== side) {
        if (side) push([xs[start], ys[j], xs[i], ys[j]]);
        start = i;
        side = s;
      }
    }
  }
  for (let i = 0; i < xs.length; i++) {
    let start = -1;
    let side = 0;
    for (let j = 0; j <= ys.length - 1; j++) {
      const left = filled(i - 1, j);
      const s = left !== filled(i, j) ? (left ? 1 : 2) : 0;
      if (s !== side) {
        if (side) push([xs[i], ys[start], xs[i], ys[j]]);
        start = j;
        side = s;
      }
    }
  }
  return { segs, corners: [...count.keys()].map((k) => k.split(",").map(Number) as [number, number]) };
}
