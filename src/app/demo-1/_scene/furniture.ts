import type { HomeId } from "@/shared/building";

export type Tone = "linen" | "white" | "oak" | "blue" | "sky" | "clay" | "leaf" | "rug" | "stone";
/** One solid piece in home coordinates: centre, size on the floor, bottom and top. */
export type Part = {
  u: number; v: number; w: number; d: number; y0: number; y1: number; tone: Tone;
  /** Corner radius on the floor. */
  r?: number;
  round?: boolean;
  /** Left out of the flat drawing. */
  hidden?: boolean;
};
type Local = Omit<Part, "u" | "v"> & { x: number; z: number };

/** Places a piece drawn facing +z at (u, v), turned by quarter turns. */
function put(u: number, v: number, turn: number, parts: Local[]): Part[] {
  return parts.map(({ x, z, w, d, ...rest }) => {
    let [px, pz, pw, pd] = [x, z, w, d];
    for (let i = 0; i < turn; i++) [px, pz, pw, pd] = [pz, -px, pd, pw];
    return { u: u + px, v: v + pz, w: pw, d: pd, ...rest };
  });
}

const sofa = (l: number): Local[] => [
  { x: 0, z: 0, w: l, d: 0.95, y0: 0.08, y1: 0.4, tone: "linen", r: 0.1 },
  { x: 0, z: -0.36, w: l, d: 0.24, y0: 0.4, y1: 0.78, tone: "linen", r: 0.08 },
  { x: -l / 2 + 0.11, z: 0.06, w: 0.22, d: 0.82, y0: 0.4, y1: 0.6, tone: "linen", r: 0.08 },
  { x: l / 2 - 0.11, z: 0.06, w: 0.22, d: 0.82, y0: 0.4, y1: 0.6, tone: "linen", r: 0.08 },
  { x: -l / 2 + 0.48, z: -0.14, w: 0.42, d: 0.16, y0: 0.42, y1: 0.74, tone: "clay", r: 0.06, hidden: true },
  { x: l / 2 - 0.5, z: -0.14, w: 0.42, d: 0.16, y0: 0.42, y1: 0.72, tone: "blue", r: 0.06, hidden: true },
];
const armchair: Local[] = [
  { x: 0, z: 0, w: 0.78, d: 0.78, y0: 0.1, y1: 0.4, tone: "blue", r: 0.16 },
  { x: 0, z: -0.3, w: 0.78, d: 0.18, y0: 0.4, y1: 0.8, tone: "blue", r: 0.08 },
];
const bed = (w: number): Local[] => [
  { x: 0, z: -1.02, w: w + 0.12, d: 0.08, y0: 0, y1: 1.05, tone: "oak", r: 0.03 },
  { x: 0, z: 0, w, d: 1.98, y0: 0.1, y1: 0.5, tone: "white", r: 0.08 },
  { x: 0, z: 0.42, w: w + 0.05, d: 1.18, y0: 0.18, y1: 0.55, tone: "sky", r: 0.08 },
  { x: -w / 4, z: -0.68, w: w * 0.42, d: 0.4, y0: 0.5, y1: 0.64, tone: "linen", r: 0.08 },
  { x: w / 4, z: -0.68, w: w * 0.42, d: 0.4, y0: 0.5, y1: 0.64, tone: "linen", r: 0.08 },
];
const block = (w: number, d: number, h: number, tone: Tone, r = 0.03): Local[] => [
  { x: 0, z: 0, w, d, y0: 0, y1: h, tone, r },
];
const tableTop = (w: number, d: number, h: number, r = 0.08): Local[] => [
  { x: 0, z: 0, w, d, y0: h - 0.06, y1: h, tone: "oak", r },
  ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]): Local => ({
    x: a * (w / 2 - 0.14), z: b * (d / 2 - 0.14), w: 0.06, d: 0.06, y0: 0, y1: h - 0.06, tone: "oak", hidden: true,
  })),
];
const chair: Local[] = [
  { x: 0, z: 0, w: 0.44, d: 0.44, y0: 0.38, y1: 0.46, tone: "linen", r: 0.08 },
  { x: 0, z: -0.2, w: 0.42, d: 0.05, y0: 0.46, y1: 0.86, tone: "oak", r: 0.02 },
  ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]): Local => ({
    x: a * 0.17, z: b * 0.17, w: 0.04, d: 0.04, y0: 0, y1: 0.38, tone: "oak", hidden: true,
  })),
];
const plant: Local[] = [
  { x: 0, z: 0, w: 0.4, d: 0.4, y0: 0, y1: 0.4, tone: "clay", round: true },
  { x: 0, z: 0, w: 0.85, d: 0.85, y0: 0.5, y1: 1.45, tone: "leaf", round: true },
];
const wc: Local[] = [
  { x: 0, z: -0.2, w: 0.4, d: 0.18, y0: 0, y1: 0.8, tone: "white", r: 0.03 },
  { x: 0, z: 0.1, w: 0.36, d: 0.5, y0: 0, y1: 0.42, tone: "white", r: 0.16 },
];
const basin = (w: number): Local[] => [
  { x: 0, z: 0, w, d: 0.48, y0: 0.35, y1: 0.82, tone: "oak", r: 0.03 },
  { x: 0, z: 0.02, w: 0.44, d: 0.32, y0: 0.82, y1: 0.9, tone: "white", r: 0.12 },
];
const tray = (w: number, d: number): Local[] => [{ x: 0, z: 0, w, d, y0: 0, y1: 0.06, tone: "sky", r: 0.03 }];
const rug = (w: number, d: number): Local[] => [{ x: 0, z: 0, w, d, y0: 0.02, y1: 0.035, tone: "rug", r: 0.04 }];

function dining(u: number, v: number, turn: number, l: number, perSide: number): Part[] {
  const out: Local[] = tableTop(l, 0.95, 0.75);
  for (let i = 0; i < perSide; i++) {
    const x = ((i + 0.5) / perSide - 0.5) * (l - 0.1);
    out.push(...chair.map((c) => ({ ...c, x: c.x + x, z: c.z - 0.62 })));
    out.push(...chair.map((c) => ({ ...c, x: c.x + x, z: -c.z + 0.62 })));
  }
  return put(u, v, turn, out);
}

const kitchen: Part[] = [
  ...put(4.85, 0.42, 0, [
    { x: 0, z: 0, w: 2.0, d: 0.6, y0: 0, y1: 0.86, tone: "white", r: 0.02 },
    { x: 0, z: 0, w: 2.04, d: 0.63, y0: 0.86, y1: 0.91, tone: "stone", r: 0.02 },
    { x: -0.4, z: 0, w: 0.6, d: 0.42, y0: 0.91, y1: 0.92, tone: "blue", r: 0.03 },
  ]),
  ...put(5.62, 1.38, 0, [
    { x: 0, z: 0, w: 0.6, d: 1.28, y0: 0, y1: 0.86, tone: "white", r: 0.02 },
    { x: 0, z: 0, w: 0.63, d: 1.3, y0: 0.86, y1: 0.91, tone: "stone", r: 0.02 },
  ]),
  ...put(3.46, 0.47, 0, block(0.7, 0.68, 1.85, "white", 0.04)),
];
const sharedBath: Part[] = [
  ...put(6.6, 1.12, 0, tray(0.95, 1.9)),
  ...put(7.45, 0.42, 0, wc),
  ...put(8.15, 0.72, 3, basin(0.95)),
];

export const FURNITURE: Record<HomeId, Part[]> = {
  A: [
    ...put(1.7, 0.36, 0, []),
    ...put(2.55, 1.2, 0, block(0.4, 1.3, 0.8, "oak")),
    ...kitchen,
    ...sharedBath,
    ...dining(3, 4.05, 0, 1.9, 3),
    ...put(2.55, 6.95, 0, rug(3, 2.7)),
    ...put(0.72, 6.95, 1, sofa(2.5)),
    ...put(2.45, 6.95, 0, tableTop(0.75, 1.25, 0.36, 0.2)),
    ...put(3.75, 7.75, 2, armchair),
    ...put(5.66, 6.9, 0, block(0.4, 2.3, 0.42, "oak")),
    ...put(5.45, 8.45, 0, plant),
    ...put(6.7, 4.12, 0, tray(1.2, 0.85)),
    ...put(6.38, 5.05, 1, wc),
    ...put(7.05, 5.2, 3, basin(0.8)),
    ...put(10.35, 1.2, 0, bed(1.5)),
    ...put(8.95, 1.05, 0, block(0.6, 1.8, 2.1, "white")),
    ...put(11.4, 0.4, 0, block(0.42, 0.4, 0.5, "oak")),
    ...put(10.75, 4.36, 0, bed(1.5)),
    ...put(9.15, 5.6, 0, block(1, 0.55, 2.1, "white")),
    ...put(9.7, 3.52, 0, block(0.42, 0.4, 0.5, "oak")),
    ...put(9.9, 8.2, 0, rug(2.9, 1.3)),
    ...put(9.9, 7.16, 0, bed(1.8)),
    ...put(8.72, 6.34, 0, block(0.42, 0.4, 0.5, "oak")),
    ...put(11.08, 6.34, 0, block(0.42, 0.4, 0.5, "oak")),
    ...put(6.42, 8.02, 0, block(0.6, 1.65, 2.1, "white")),
    ...put(11.35, 8.4, 0, plant),
  ],
  B: [
    ...put(2.55, 1.2, 0, block(0.4, 1.3, 0.8, "oak")),
    ...kitchen,
    ...sharedBath,
    ...dining(1.75, 5.15, 1, 2.3, 4),
    ...put(5.15, 7.05, 0, rug(3.1, 2.9)),
    ...put(3.55, 7.05, 1, sofa(2.7)),
    ...put(5.2, 7.05, 0, tableTop(0.8, 1.4, 0.36, 0.2)),
    ...put(7.16, 6.9, 0, block(0.4, 2.6, 0.42, "oak")),
    ...put(5.1, 5.15, 0, armchair),
    ...put(1.05, 8.1, 1, armchair),
    ...put(2.2, 8.35, 0, plant),
    ...put(10.35, 1.2, 0, bed(1.5)),
    ...put(8.95, 1.05, 0, block(0.6, 1.8, 2.1, "white")),
    ...put(9.55, 3.58, 0, block(1.8, 0.55, 2.1, "white")),
    ...put(11.4, 4.42, 0, tray(0.95, 2.1)),
    ...put(10.65, 3.62, 0, wc),
    ...put(10.42, 5.25, 2, basin(0.8)),
    ...put(9.0, 7.45, 0, rug(1.6, 2.7)),
    ...put(8.72, 7.45, 1, bed(1.7)),
    ...put(7.85, 8.6, 0, block(0.4, 0.42, 0.5, "oak")),
    ...put(11.3, 6.0, 0, tableTop(1, 0.5, 0.75, 0.04)),
    ...put(11.3, 8.3, 3, armchair),
  ],
};
