export const DEMO = {
  name: "Codename City",
  city: "Bhubaneswar",
  note: "Demo by MindPolar Forge. The building shown is invented.",
  mapNote: "Illustrative map, not to scale.",
} as const;

export type PlaceId = "hospital" | "school" | "airport" | "it" | "heritage" | "park";
export type Place = {
  id: PlaceId;
  kind: string;
  /** For a small tag on a map. */
  short: string;
  example: string;
  line: string;
  /** Illustrative map position with the building at 0,0; about -10..10, y down. */
  x: number;
  y: number;
};

/** Real places in the city, at invented positions. State no distance or time. */
export const PLACES: Place[] = [
  { id: "hospital", kind: "Hospital", short: "Hospital", example: "Apollo Hospitals", line: "Specialist care in the city, for parents and for peace of mind.", x: 4.5, y: -3.5 },
  { id: "school", kind: "Schools and universities", short: "Schools", example: "KIIT, Utkal University", line: "From a first classroom to a final degree, without leaving the city.", x: -4, y: -6 },
  { id: "airport", kind: "Airport", short: "Airport", example: "Biju Patnaik International", line: "The way home for family who live abroad.", x: -7.5, y: 4 },
  { id: "it", kind: "IT and business", short: "IT hub", example: "Infocity", line: "Where much of the city goes to work.", x: 2, y: -8 },
  { id: "heritage", kind: "Temples and heritage", short: "Temples", example: "Old Town, Lingaraj Temple", line: "Streets and stone that have been here for centuries.", x: 6.5, y: 5 },
  { id: "park", kind: "Green spaces", short: "Parks", example: "Ekamra Kanan", line: "Gardens and a lake for slow mornings.", x: -6.5, y: -1.5 },
];

export const AMENITIES = [
  { id: "pool", name: "Garden pool", line: "A long pool at the foot of the tower, shaded by trees." },
  { id: "sky-garden", name: "Sky garden", line: "A whole floor left open, planted and shared, halfway up." },
  { id: "terrace", name: "Roof terrace", line: "The top of the building belongs to everyone who lives in it." },
  { id: "lobby", name: "Lobby", line: "A tall, quiet room between the garden and the lifts." },
] as const;
