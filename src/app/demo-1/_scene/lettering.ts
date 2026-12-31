import * as THREE from "three";

export const LEADING = 0.98;

/** Lettering as a flat sheet, one unit per em, ready to lie on paper or stand up. */
export function lettering(lines: string[], family: string, color: string, align: "left" | "center" | "right" = "center") {
  const canvas = document.createElement("canvas");
  const c = canvas.getContext("2d")!;
  const setup = (px: number) => {
    c.font = `650 ${px}px ${family}`;
    c.fontStretch = "expanded";
    c.letterSpacing = `${-0.035 * px}px`;
  };
  setup(100);
  const widest = Math.max(...lines.map((l) => c.measureText(l).width)) / 100 + 0.12;
  const px = Math.min(190, 4000 / widest);
  const h = lines.length * LEADING + 0.3;
  canvas.width = Math.ceil(widest * px);
  canvas.height = Math.ceil(h * px);
  setup(px);
  c.fillStyle = color;
  c.textAlign = align;
  c.textBaseline = "alphabetic";
  const x = align === "center" ? canvas.width / 2 : align === "left" ? 0.04 * px : canvas.width - 0.04 * px;
  lines.forEach((l, i) => c.fillText(l, x, (0.15 + LEADING * i + 0.84) * px));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return { map, w: widest, h };
}

export function letteringMesh(lines: string[], family: string, color: string, align?: "left" | "center" | "right") {
  const { map, w, h } = lettering(lines, family, color, align);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  mesh.userData = { w, h };
  return mesh;
}
