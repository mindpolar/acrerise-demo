import * as THREE from "three";
import type { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { Bag, INK } from "./build";
import { warp } from "./town";

/** The fairground at the edge of town. */
export class Fair {
  readonly group = new THREE.Group();
  private wheel = new THREE.Group();
  private round = new THREE.Group();
  private balloon = new THREE.Group();
  private train: THREE.Group[] = [];
  private track: THREE.CatmullRomCurve3;

  constructor(lines: LineMaterial, solid: THREE.Material) {
    const [x, z] = warp(0.7, 8.9);
    this.group.position.set(x, 0, z);
    const base = new Bag();
    base.slab({ x0: -46, x1: 46, y0: 0, y1: 0.8, z0: -30, z1: 28 }, 16, INK.lawn, true);
    for (const s of [-1, 1]) for (const f of [-1, 1]) base.line(-14 + s * 13, 0.8, f * 4, -14, 32, f * 4);
    base.add(new THREE.CylinderGeometry(1.1, 1.1, 10, 12).rotateX(Math.PI / 2).translate(-14, 32, 0), INK.line);
    // An open-air stage with curved steps.
    for (let i = 0; i < 4; i++) base.add(new THREE.RingGeometry(8 + i * 3, 11 + i * 3, 30, 1, 0, Math.PI).rotateX(-Math.PI / 2).translate(28, 1.2 + i * 1.3, -2), i % 2 ? "#ffffff" : INK.sky);
    this.group.add(base.group(solid, lines));

    const w = new Bag();
    const R = 25;
    const n = 16;
    for (const f of [-2, 2])
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * 6.2832;
        const b = ((i + 1) / 48) * 6.2832;
        w.line(Math.cos(a) * R, Math.sin(a) * R, f, Math.cos(b) * R, Math.sin(b) * R, f);
        if (i % 3 === 0) w.line(0, 0, f, Math.cos(a) * R, Math.sin(a) * R, f);
      }
    const cabins = [INK.act, INK.line, "#f2b84b", "#ffffff"];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832;
      w.add(new THREE.SphereGeometry(2.7, 14, 10).translate(Math.cos(a) * (R + 1), Math.sin(a) * (R + 1), 0), cabins[i % 4]);
    }
    this.wheel.add(w.group(solid, lines));
    this.wheel.position.set(-14, 32, 0);

    const m = new Bag();
    for (let i = 0; i < 12; i++) m.add(new THREE.ConeGeometry(11, 7, 3, 1, true, (i / 12) * 6.2832, 6.2832 / 12).translate(0, 13, 0), i % 2 ? "#ffffff" : INK.act);
    m.add(new THREE.CylinderGeometry(11, 11, 1.2, 36).translate(0, 1.4, 0), "#ffffff");
    m.add(new THREE.CylinderGeometry(1.6, 1.6, 9, 12).translate(0, 5.6, 0), INK.sky);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.2832;
      m.line(Math.cos(a) * 8.6, 2, Math.sin(a) * 8.6, Math.cos(a) * 8.6, 10, Math.sin(a) * 8.6);
      m.add(new THREE.SphereGeometry(1.4, 10, 8).scale(1.5, 1, 0.8).translate(Math.cos(a) * 8.6, 4.6 + (i % 2) * 1.4, Math.sin(a) * 8.6), i % 2 ? INK.line : "#f2b84b");
    }
    this.round.add(m.group(solid, lines));
    this.round.position.set(26, 0.6, 15);

    const b = new Bag();
    const wedge = [INK.act, "#ffffff"];
    for (let i = 0; i < 12; i++) b.add(new THREE.SphereGeometry(12, 5, 20, (i / 12) * 6.2832, 6.2832 / 12).scale(1, 1.14, 1).translate(0, 22, 0), wedge[i % 2]);
    b.box({ x0: -2.4, x1: 2.4, y0: 0, y1: 4, z0: -2.4, z1: 2.4 }, INK.clay);
    for (const s of [-1, 1]) for (const f of [-1, 1]) b.line(s * 2.4, 4, f * 2.4, s * 7, 12.4, f * 7);
    this.balloon.add(b.group(solid, lines));

    // A coaster that loops round the whole park.
    const spots: [number, number, number][] = [[-42, 5, 4], [-40, 9, -16], [-24, 22, -25], [-4, 9, -26], [14, 24, -25], [34, 10, -23], [43, 6, -6], [41, 17, 10], [33, 6, 23], [10, 5, 25], [-8, 15, 24], [-28, 6, 22]];
    this.track = new THREE.CatmullRomCurve3(spots.map((p) => new THREE.Vector3(...p)), true, "centripetal");
    const rail = new Bag();
    rail.add(new THREE.TubeGeometry(this.track, 260, 0.55, 6, true), INK.act);
    for (let i = 0; i < 54; i++) {
      const p = this.track.getPointAt(i / 54);
      rail.line(p.x - 1, 0.8, p.z, p.x, p.y, p.z).line(p.x + 1, 0.8, p.z, p.x, p.y, p.z);
    }
    this.group.add(rail.group(solid, lines));
    for (let i = 0; i < 5; i++) {
      const car = new Bag();
      car.slab({ x0: -1.3, x1: 1.3, y0: 0.6, y1: 2.6, z0: -1.7, z1: 1.7 }, 0.7, i ? INK.line : "#f2b84b");
      const c = car.group(solid, lines);
      this.train.push(c);
      this.group.add(c);
    }
    this.group.add(this.wheel, this.round, this.balloon);
    this.move(0);
  }

  move(time: number) {
    this.wheel.rotation.z = time * 0.16;
    this.round.rotation.y = time * 0.5;
    this.train.forEach((c, i) => {
      const at = (time * 0.045 - i * 0.0155 + 10) % 1;
      const p = this.track.getPointAt(at);
      c.position.copy(p);
      c.lookAt(this.group.localToWorld(p.add(this.track.getTangentAt(at))));
    });
    this.balloon.position.set(-150 + Math.sin(time * 0.11) * 16, 96 + Math.sin(time * 0.5) * 4, -58 + Math.cos(time * 0.09) * 12);
  }
}
