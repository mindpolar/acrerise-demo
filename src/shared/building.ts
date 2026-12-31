/**
 * The invented building shown by every demo. Units are metres.
 *
 * Four homes turn around a 6 x 6 core like a pinwheel. Each home is drawn once
 * in its own coordinates: u runs 0..12 along the core side, v runs 0..9 outward.
 * In the world, home i is { x: u - 3, z: v + 3 } turned by i * 90 degrees.
 */
export type HomeId = "A" | "B";
export type Rect = { u0: number; v0: number; u1: number; v1: number };
export type Room = {
  id: string;
  name: string;
  /** One or two rectangles; an L-shaped room has two. */
  rects: Rect[];
  /** Where a label or a standing visitor goes. */
  center: { u: number; v: number };
  note: string;
};
export type Opening = {
  kind: "door" | "window" | "open";
  /** Measured along the wall from its start, in metres. */
  from: number;
  to: number;
};
export type Wall = {
  /** Start and end; every wall is straight along u or v. */
  a: [number, number];
  b: [number, number];
  outer: boolean;
  openings: Opening[];
};
export type HomePlan = {
  id: HomeId;
  name: string;
  summary: string;
  rooms: Room[];
  walls: Wall[];
};

export const HOME_SIZE = { u: 12, v: 9 } as const;
export const CORE_HALF = 3;
export const FLOOR_HEIGHT = 3.2;
export const WALL_HEIGHT = 2.9;
export const WALL_THICKNESS = { outer: 0.24, inner: 0.12 } as const;
export const FLOOR_COUNT = 24;
/** This floor is an open garden and has no homes. */
export const GARDEN_FLOOR = 12;
/** Homes around the core, in quarter turns. */
export const HOMES_ON_FLOOR: HomeId[] = ["A", "B", "A", "B"];

const wall = (
  a: [number, number],
  b: [number, number],
  outer: boolean,
  openings: Opening[] = [],
): Wall => ({ a, b, outer, openings });
const door = (from: number, to: number): Opening => ({ kind: "door", from, to });
const windowAt = (from: number, to: number): Opening => ({ kind: "window", from, to });
const open = (from: number, to: number): Opening => ({ kind: "open", from, to });

const homeA: HomePlan = {
  id: "A",
  name: "Home A",
  summary: "Three bedrooms, with the living room opening to a deep balcony.",
  rooms: [
    { id: "foyer", name: "Foyer", rects: [{ u0: 0, v0: 0, u1: 3, v1: 2.2 }], center: { u: 1.5, v: 1.1 }, note: "A place to pause before the home opens up." },
    { id: "kitchen", name: "Kitchen", rects: [{ u0: 3, v0: 0, u1: 6, v1: 2.2 }], center: { u: 4.5, v: 1.1 }, note: "Open to the dining table, so the cook is never alone." },
    { id: "living", name: "Living and dining", rects: [{ u0: 0, v0: 2.2, u1: 6, v1: 9 }], center: { u: 3, v: 5.8 }, note: "One long room that runs straight out to the balcony." },
    { id: "bath", name: "Bathroom", rects: [{ u0: 6, v0: 0, u1: 8.5, v1: 2.2 }], center: { u: 7.25, v: 1.1 }, note: "Shared by the two smaller bedrooms." },
    { id: "passage", name: "Passage", rects: [{ u0: 6, v0: 2.2, u1: 8.5, v1: 3.6 }, { u0: 7.4, v0: 3.6, u1: 8.5, v1: 6 }], center: { u: 7.95, v: 3.4 }, note: "Keeps the bedrooms away from the living room." },
    { id: "ensuite", name: "Main bathroom", rects: [{ u0: 6, v0: 3.6, u1: 7.4, v1: 6 }], center: { u: 6.7, v: 4.8 }, note: "Opens only from the main bedroom." },
    { id: "bedroom3", name: "Bedroom three", rects: [{ u0: 8.5, v0: 0, u1: 12, v1: 3.2 }], center: { u: 10.25, v: 1.6 }, note: "For a child, a guest or a desk." },
    { id: "bedroom2", name: "Bedroom two", rects: [{ u0: 8.5, v0: 3.2, u1: 12, v1: 6 }], center: { u: 10.25, v: 4.6 }, note: "Quiet, with its own side window." },
    { id: "main", name: "Main bedroom", rects: [{ u0: 6, v0: 6, u1: 12, v1: 9 }], center: { u: 9, v: 7.5 }, note: "The corner room, with windows on two sides." },
  ],
  walls: [
    wall([0, 0], [12, 0], true, [door(1, 2)]),
    wall([12, 0], [12, 9], true, [windowAt(0.8, 2.4), windowAt(3.8, 5.4), windowAt(6.7, 8.3)]),
    wall([0, 9], [12, 9], true, [windowAt(0.8, 5.2), windowAt(7.2, 10.8)]),
    wall([0, 0], [0, 9], true, [windowAt(6.6, 8.2)]),
    wall([0, 2.2], [6, 2.2], false, [open(0.7, 2.4), open(3.5, 5.5)]),
    wall([3, 0], [3, 2.2], false),
    wall([6, 0], [6, 9], false, [open(2.45, 3.45)]),
    wall([6, 2.2], [8.5, 2.2], false, [door(1.5, 2.3)]),
    wall([8.5, 0], [8.5, 6], false, [door(2.3, 3.1), door(4, 4.85)]),
    wall([8.5, 3.2], [12, 3.2], false),
    wall([6, 3.6], [7.4, 3.6], false),
    wall([7.4, 3.6], [7.4, 6], false),
    wall([6, 6], [12, 6], false, [door(0.3, 1.1), door(1.5, 2.35)]),
  ],
};

const homeB: HomePlan = {
  id: "B",
  name: "Home B",
  summary: "Two bedrooms and a wider living room, made for having people over.",
  rooms: [
    { id: "foyer", name: "Foyer", rects: [{ u0: 0, v0: 0, u1: 3, v1: 2.2 }], center: { u: 1.5, v: 1.1 }, note: "A place to pause before the home opens up." },
    { id: "kitchen", name: "Kitchen", rects: [{ u0: 3, v0: 0, u1: 6, v1: 2.2 }], center: { u: 4.5, v: 1.1 }, note: "Open to the dining table, so the cook is never alone." },
    { id: "living", name: "Living and dining", rects: [{ u0: 0, v0: 2.2, u1: 7.5, v1: 9 }], center: { u: 3.75, v: 5.8 }, note: "The widest room in the building." },
    { id: "bath", name: "Guest bathroom", rects: [{ u0: 6, v0: 0, u1: 8.5, v1: 2.2 }], center: { u: 7.25, v: 1.1 }, note: "Close to the living room and the guest bedroom." },
    { id: "passage", name: "Passage", rects: [{ u0: 7.5, v0: 2.2, u1: 8.5, v1: 5.6 }], center: { u: 8, v: 3.9 }, note: "Keeps the bedrooms away from the living room." },
    { id: "guest", name: "Guest bedroom", rects: [{ u0: 8.5, v0: 0, u1: 12, v1: 3.2 }], center: { u: 10.25, v: 1.6 }, note: "For parents who stay a while." },
    { id: "ensuite", name: "Dressing and bath", rects: [{ u0: 8.5, v0: 3.2, u1: 12, v1: 5.6 }], center: { u: 10.25, v: 4.4 }, note: "With a window of its own." },
    { id: "main", name: "Main bedroom", rects: [{ u0: 7.5, v0: 5.6, u1: 12, v1: 9 }], center: { u: 9.75, v: 7.3 }, note: "The corner room, with windows on two sides." },
  ],
  walls: [
    wall([0, 0], [12, 0], true, [door(1, 2)]),
    wall([12, 0], [12, 9], true, [windowAt(0.8, 2.4), windowAt(4, 5), windowAt(6.5, 8.2)]),
    wall([0, 9], [12, 9], true, [windowAt(0.8, 6.7), windowAt(8.4, 11.1)]),
    wall([0, 0], [0, 9], true, [windowAt(6.6, 8.2)]),
    wall([0, 2.2], [6, 2.2], false, [open(0.7, 2.4), open(3.5, 5.5)]),
    wall([3, 0], [3, 2.2], false),
    wall([6, 0], [6, 2.2], false),
    wall([6, 2.2], [8.5, 2.2], false, [door(1.6, 2.35)]),
    wall([7.5, 2.2], [7.5, 9], false, [open(0.4, 1.4)]),
    wall([8.5, 0], [8.5, 5.6], false, [door(2.3, 3.1)]),
    wall([8.5, 3.2], [12, 3.2], false),
    wall([7.5, 5.6], [12, 5.6], false, [door(0.1, 0.9), door(1.6, 2.4)]),
  ],
};

export const HOMES: Record<HomeId, HomePlan> = { A: homeA, B: homeB };

/**
 * Balconies alternate floor by floor: off the living room on odd floors, off
 * the main bedroom on even ones. The slab runs outward from v = 9.
 */
export function balconyFor(floor: number): Rect {
  return floor % 2 === 1
    ? { u0: 0.3, v0: 9, u1: 6.3, v1: 11 }
    : { u0: 5.7, v0: 9, u1: 11.7, v1: 11 };
}

/** Home coordinates to world coordinates, for the home at quarter turn `turn`. */
export function toWorld(u: number, v: number, turn: number): { x: number; z: number } {
  let x = u - CORE_HALF;
  let z = v + CORE_HALF;
  for (let i = 0; i < ((turn % 4) + 4) % 4; i++) [x, z] = [z, -x];
  return { x, z };
}
