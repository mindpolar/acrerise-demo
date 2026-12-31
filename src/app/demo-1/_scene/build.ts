import * as THREE from "three";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const INK = {
  line: "#141414",
  ink: "#141414",
  act: "#b83a0b",
  wall: "#ffffff",
  paper: "#fdfdfc",
  glass: "#cfd8dc",
  oak: "#d9c3a5",
  floor: "#ece2d3",
  sky: "#dfe3e4",
  linen: "#f3eee6",
  clay: "#d98f6c",
  leaf: "#a9cdb0",
  water: "#a9cfe0",
  lawn: "#dcebdd",
  stone: "#dcdcd9",
  rug: "#ecebe7",
} as const;

export type Box = { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number };

/** Collects coloured solids and lines, then turns each into one draw call. */
export class Bag {
  private geoms: THREE.BufferGeometry[] = [];
  private lines: number[] = [];
  /** Applied to everything added while it is set. */
  matrix: THREE.Matrix4 | null = null;

  add(g: THREE.BufferGeometry, color: string) {
    const flat = g.index ? g.toNonIndexed() : g;
    if (flat !== g) g.dispose();
    for (const name of Object.keys(flat.attributes)) if (name !== "position" && name !== "normal") flat.deleteAttribute(name);
    const c = new THREE.Color(color);
    const n = flat.attributes.position.count;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(colors, i * 3);
    flat.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    if (this.matrix) flat.applyMatrix4(this.matrix);
    this.geoms.push(flat);
    return this;
  }

  box(b: Box, color: string, edges = false) {
    const g = new THREE.BoxGeometry(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0);
    g.translate((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2);
    this.add(g, color);
    if (edges) this.boxEdges(b);
    return this;
  }

  /** A box with only its four sides, for walls whose top is drawn on its own. */
  sides(b: Box, color: string) {
    const g = new THREE.BoxGeometry(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0).toNonIndexed();
    // Faces come in the order +x, -x, +y, -y, +z, -z, six corners each.
    for (const name of ["position", "normal"]) {
      const a = g.attributes[name].array as Float32Array;
      g.setAttribute(name, new THREE.BufferAttribute(new Float32Array([...a.slice(0, 36), ...a.slice(72)]), 3));
    }
    g.deleteAttribute("uv");
    g.translate((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2);
    return this.add(g, color);
  }

  /** A slab with rounded corners on plan, standing on y0. */
  slab(b: Box, r: number, color: string, edges = false, bevel = 0) {
    const w = b.x1 - b.x0;
    const d = b.z1 - b.z0;
    const pts = roundedRect(w, d, r);
    const shape = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
    const h = b.y1 - b.y0;
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.001, h - bevel * 2),
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelOffset: -bevel,
      bevelThickness: bevel,
      bevelSegments: 2,
      steps: 1,
    });
    g.rotateX(-Math.PI / 2);
    const cx = (b.x0 + b.x1) / 2;
    const cz = (b.z0 + b.z1) / 2;
    g.translate(cx, b.y0 + bevel, cz);
    this.add(g, color);
    if (edges) {
      this.loop(pts, cx, cz, b.y1);
      if (h > 0.1) this.loop(pts, cx, cz, b.y0);
    }
    return this;
  }

  loop(pts: [number, number][], cx: number, cz: number, y: number) {
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      this.line(p[0] + cx, y, p[1] + cz, q[0] + cx, y, q[1] + cz);
    });
    return this;
  }

  line(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
    if (this.matrix) {
      const a = new THREE.Vector3(x0, y0, z0).applyMatrix4(this.matrix);
      const b = new THREE.Vector3(x1, y1, z1).applyMatrix4(this.matrix);
      this.lines.push(a.x, a.y, a.z, b.x, b.y, b.z);
    } else this.lines.push(x0, y0, z0, x1, y1, z1);
    return this;
  }

  boxEdges(b: Box) {
    for (const y of [b.y0, b.y1]) {
      this.line(b.x0, y, b.z0, b.x1, y, b.z0).line(b.x1, y, b.z0, b.x1, y, b.z1);
      this.line(b.x1, y, b.z1, b.x0, y, b.z1).line(b.x0, y, b.z1, b.x0, y, b.z0);
    }
    for (const x of [b.x0, b.x1]) for (const z of [b.z0, b.z1]) this.line(x, b.y0, z, x, b.y1, z);
    return this;
  }

  geometry(): THREE.BufferGeometry | null {
    if (!this.geoms.length) return null;
    const g = mergeGeometries(this.geoms)!;
    this.geoms.forEach((x) => x.dispose());
    this.geoms = [];
    return g;
  }

  lineGeometry(): LineSegmentsGeometry | null {
    if (!this.lines.length) return null;
    return new LineSegmentsGeometry().setPositions(this.lines);
  }

  /** Both as a group. Meshes cast and receive shadow. */
  group(mat: THREE.Material, lineMat: LineMaterial): THREE.Group {
    const out = new THREE.Group();
    const g = this.geometry();
    if (g) {
      const m = new THREE.Mesh(g, mat);
      m.castShadow = m.receiveShadow = true;
      out.add(m);
    }
    const l = this.lineGeometry();
    if (l) out.add(new LineSegments2(l, lineMat));
    return out;
  }
}

export function roundedRect(w: number, d: number, r: number, steps = 5): [number, number][] {
  const q = Math.min(r, w / 2 - 0.001, d / 2 - 0.001);
  if (q <= 0) return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
  const pts: [number, number][] = [];
  const corners: [number, number, number][] = [
    [w / 2 - q, -d / 2 + q, -Math.PI / 2],
    [w / 2 - q, d / 2 - q, 0],
    [-w / 2 + q, d / 2 - q, Math.PI / 2],
    [-w / 2 + q, -d / 2 + q, Math.PI],
  ];
  for (const [cx, cy, a] of corners)
    for (let i = 0; i <= steps; i++) {
      const t = a + (i / steps) * (Math.PI / 2);
      pts.push([cx + Math.cos(t) * q, cy + Math.sin(t) * q]);
    }
  return pts;
}

/** Colours come from the vertices; one material serves almost everything. */
export const solidMaterial = () =>
  new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });

export const lineMaterial = (color: string, width: number) =>
  new LineMaterial({ color, linewidth: width, transparent: true });

/** Where the town starts to melt into the paper, and where it is gone. */
export const MELT = 255;
export const FAR = 420;

/** Lets things melt into the paper far from the tower, so the town has no edge. */
export function meltAway<T extends THREE.Material>(mat: T, from: number, to: number): T {
  mat.onBeforeCompile = (s) => {
    const spot = s.vertexShader.includes("instanceStart")
      ? "vec4(position.y < 0.5 ? instanceStart : instanceEnd, 1.0)"
      : "spotAt(transformed)";
    s.vertexShader = s.vertexShader
      .replace("void main() {", "varying vec2 vSpot;\nvec4 spotAt(vec3 p) {\n#ifdef USE_INSTANCING\nreturn instanceMatrix * vec4(p, 1.0);\n#else\nreturn vec4(p, 1.0);\n#endif\n}\nvoid main() {")
      .replace("#include <fog_vertex>", `vSpot = (modelMatrix * ${spot}).xz;\n#include <fog_vertex>`);
    s.fragmentShader = s.fragmentShader
      .replace("void main() {", "varying vec2 vSpot;\nvoid main() {")
      .replace(/}\s*$/, `gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.9647, 0.9647, 0.9569), smoothstep(${from.toFixed(1)}, ${to.toFixed(1)}, length(vSpot)));\n}`);
  };
  return mat;
}

/** Seeded, so the town is the same on every visit. */
export function random(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}
