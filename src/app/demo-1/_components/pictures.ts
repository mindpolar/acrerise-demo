export type Picture = { id: string; title: string; line: string; alt: string };

/** Painted pictures, in the order the viewer shows them. Files: /demo-1/pictures/<id>.webp and <id>-s.webp. */
export const PICTURES: Picture[] = [
  { id: "tower", title: "The tower", line: "Morning light on the garden side.", alt: "The pale stone tower with deep balconies, a garden floor halfway up, and a pool at its foot." },
  { id: "a-living", title: "Living and dining", line: "One long room that runs straight out to the balcony.", alt: "A bright living room with a linen sofa, a dining table and tall windows to a balcony." },
  { id: "a-main", title: "Main bedroom", line: "The corner room, with windows on two sides.", alt: "A calm bedroom with an oak headboard, pale bedding and a tall window." },
  { id: "terrace", title: "Roof terrace", line: "The top of the building belongs to everyone who lives in it.", alt: "A planted roof terrace with a light frame overhead and a wide view of the city." },
  { id: "sky-garden", title: "Sky garden", line: "A whole floor left open, planted and shared, halfway up.", alt: "An open garden floor inside the tower, with trees, benches and the city beyond." },
  { id: "lobby", title: "Lobby", line: "A tall, quiet room between the garden and the lifts.", alt: "A tall lobby in pale stone and oak, open to the garden." },
  { id: "pool", title: "Garden pool", line: "A long pool at the foot of the tower, shaded by trees.", alt: "A long pool with loungers under trees, the tower rising behind it." },
];
