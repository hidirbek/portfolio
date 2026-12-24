import * as THREE from 'three';

/** A polyline you can walk along at constant speed: `at(0.5)` is halfway by distance. */
export class Trace {
  pts: THREE.Vector3[];
  len: number[] = [0];
  total = 0;

  constructor(points: readonly (readonly [number, number, number])[]) {
    this.pts = points.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
    for (let i = 1; i < this.pts.length; i++) {
      this.total += this.pts[i].distanceTo(this.pts[i - 1]);
      this.len.push(this.total);
    }
  }

  at(u: number, out: THREE.Vector3) {
    const d = (u < 0 ? 0 : u > 1 ? 1 : u) * this.total;
    for (let i = 1; i < this.pts.length; i++) {
      if (d <= this.len[i]) {
        const k = (d - this.len[i - 1]) / (this.len[i] - this.len[i - 1] || 1);
        return out.lerpVectors(this.pts[i - 1], this.pts[i], k);
      }
    }
    return out.copy(this.pts[this.pts.length - 1]);
  }

  /** Share of the whole length covered when the walker reaches corner i. */
  share(i: number) {
    return this.total ? this.len[i] / this.total : 0;
  }
}
