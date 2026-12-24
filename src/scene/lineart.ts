import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { accentColor, dimColor, inkColor, roomColor, uDpr, uPointScale } from './shared';

/**
 * Line-drawing toolkit for the blueprint room. Systems are drawn the way an engineer
 * would sketch them: white lines, hidden lines removed, yellow for whatever is moving.
 *
 * Hidden lines are removed by filling faces with the room colour itself, so a solid
 * object simply covers what is behind it.
 */
export type Tone = 'ink' | 'dim' | 'accent';
const TONES: Record<Tone, THREE.Color> = { ink: inkColor, dim: dimColor, accent: accentColor };

export function lineMaterial(
  tone: Tone | THREE.Color = 'ink',
  width = 1.3,
  opts: { opacity?: number; dashed?: boolean; dashSize?: number; gapSize?: number; depthTest?: boolean } = {},
) {
  const m = new LineMaterial({
    linewidth: width,
    transparent: true,
    opacity: opts.opacity ?? 1,
    dashed: opts.dashed ?? false,
    dashSize: opts.dashSize ?? 1,
    gapSize: opts.gapSize ?? 1,
    depthTest: opts.depthTest ?? true,
    depthWrite: false,
    fog: true,
    toneMapped: false,
  });
  // Share the colour object: the line follows the room without further work.
  m.color = typeof tone === 'string' ? TONES[tone] : tone;
  return m;
}

/** Collects line segments, then turns them into one drawable object. */
export class Segs {
  a: number[] = [];

  line(ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
    this.a.push(ax, ay, az, bx, by, bz);
    return this;
  }

  path(pts: readonly (readonly [number, number, number])[], closed = false) {
    for (let i = 1; i < pts.length; i++) this.line(...pts[i - 1], ...pts[i]);
    if (closed && pts.length > 2) this.line(...pts[pts.length - 1], ...pts[0]);
    return this;
  }

  /** Rectangle lying flat at height y. */
  rectXZ(x0: number, z0: number, x1: number, z1: number, y: number) {
    return this.path(
      [
        [x0, y, z0],
        [x1, y, z0],
        [x1, y, z1],
        [x0, y, z1],
      ],
      true,
    );
  }

  /** Upright rectangle facing the z axis. */
  rectXY(x0: number, y0: number, x1: number, y1: number, z: number) {
    return this.path(
      [
        [x0, y0, z],
        [x1, y0, z],
        [x1, y1, z],
        [x0, y1, z],
      ],
      true,
    );
  }

  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
    this.rectXZ(x0, z0, x1, z1, y0).rectXZ(x0, z0, x1, z1, y1);
    this.line(x0, y0, z0, x0, y1, z0).line(x1, y0, z0, x1, y1, z0);
    this.line(x1, y0, z1, x1, y1, z1).line(x0, y0, z1, x0, y1, z1);
    return this;
  }

  circleXZ(cx: number, y: number, cz: number, r: number, n = 56) {
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2;
      const a1 = ((i + 1) / n) * Math.PI * 2;
      this.line(cx + Math.cos(a0) * r, y, cz + Math.sin(a0) * r, cx + Math.cos(a1) * r, y, cz + Math.sin(a1) * r);
    }
    return this;
  }

  get count() {
    return this.a.length / 6;
  }

  build(mat: LineMaterial) {
    const g = new LineSegmentsGeometry();
    g.setPositions(this.a.length ? this.a : [0, 0, 0, 0, 0, 0]);
    const l = new LineSegments2(g, mat);
    if (mat.dashed) l.computeLineDistances();
    l.frustumCulled = false;
    return l;
  }
}

/** Show only the first `k` share (0 … 1) of a line object's segments: lines that draw themselves. */
export function reveal(l: LineSegments2, k: number) {
  const total = l.geometry.attributes.instanceStart.count;
  const n = Math.max(0, Math.min(total, Math.round(total * k)));
  l.geometry.instanceCount = n;
  l.visible = n > 0;
}

/** Overwrite a line object's segments in place (same number of segments as it was built with). */
export function rewrite(l: LineSegments2, a: ArrayLike<number>) {
  const data = (l.geometry.attributes.instanceStart as THREE.InterleavedBufferAttribute).data;
  (data.array as Float32Array).set(a);
  data.needsUpdate = true;
}

/** Faces in the room colour. Pushed back a hair so the edges drawn on top never flicker. */
export const faceMaterial = new THREE.MeshBasicMaterial({
  polygonOffset: true,
  polygonOffsetFactor: 1.5,
  polygonOffsetUnits: 2,
  toneMapped: false,
  fog: false,
});
faceMaterial.color = roomColor;

const shared = new Map<string, LineMaterial>();
function sharedLine(tone: Tone, width: number) {
  const key = `${tone}|${width}`;
  let m = shared.get(key);
  if (!m) {
    m = lineMaterial(tone, width);
    shared.set(key, m);
  }
  return m;
}

/** A solid drawn as an outline: room-coloured faces plus its hard edges. `width` 0 picks the usual pen for the tone. */
export function lineArt(geometry: THREE.BufferGeometry, tone: Tone = 'ink', angle = 24, width = 0) {
  const g = new THREE.Group();
  const faces = new THREE.Mesh(geometry, faceMaterial);
  const edges = new THREE.EdgesGeometry(geometry, angle);
  const lg = new LineSegmentsGeometry();
  lg.setPositions(edges.getAttribute('position').array as Float32Array);
  edges.dispose();
  const lines = new LineSegments2(lg, sharedLine(tone, width || (tone === 'accent' ? 1.5 : 1.3)));
  g.add(faces, lines);
  return g;
}

/** Edge width for the box shader, in device pixels. Kept in step with the renderer by `syncLineart`. */
const uPxBox = { value: 1 };
export function syncLineart() {
  uPxBox.value = 0.85 * uDpr.value;
}

/**
 * Many boxes in one draw call. Each has room-coloured faces and edges drawn in the
 * fragment shader from its UVs, a constant number of pixels wide. `fill` tints the
 * faces towards the edge colour, for a box that is being scanned or picked.
 */
export class EdgeBoxes {
  mesh: THREE.Mesh;
  private pos: THREE.InstancedBufferAttribute;
  private size: THREE.InstancedBufferAttribute;
  private tint: THREE.InstancedBufferAttribute;
  private fillA: THREE.InstancedBufferAttribute;

  constructor(readonly max: number) {
    const box = new THREE.BoxGeometry(1, 1, 1);
    const g = new THREE.InstancedBufferGeometry();
    g.index = box.index;
    g.setAttribute('position', box.getAttribute('position'));
    g.setAttribute('uv', box.getAttribute('uv'));
    this.pos = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    this.size = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    this.tint = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3);
    this.fillA = new THREE.InstancedBufferAttribute(new Float32Array(max), 1);
    for (const a of [this.pos, this.size, this.tint, this.fillA]) a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aPos', this.pos);
    g.setAttribute('aSize', this.size);
    g.setAttribute('aTint', this.tint);
    g.setAttribute('aFill', this.fillA);
    g.instanceCount = max;

    const mat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uBg: { value: null }, uPx: { value: 1 } }]),
      vertexShader: /* glsl */ `
        attribute vec3 aPos;
        attribute vec3 aSize;
        attribute vec3 aTint;
        attribute float aFill;
        varying vec2 vUv;
        varying vec3 vTint;
        varying float vFill;
        #include <common>
        #include <fog_pars_vertex>
        void main() {
          vUv = uv;
          vTint = aTint;
          vFill = aFill;
          vec4 mvPosition = modelViewMatrix * vec4(position * aSize + aPos, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uBg;
        uniform float uPx;
        varying vec2 vUv;
        varying vec3 vTint;
        varying float vFill;
        #include <common>
        #include <fog_pars_fragment>
        void main() {
          vec2 d = max(fwidth(vUv), vec2(1e-6));
          vec2 e = min(vUv, 1.0 - vUv) / d;
          float line = 1.0 - smoothstep(uPx - 0.6, uPx + 0.6, min(e.x, e.y));
          vec3 col = mix(mix(uBg, vTint, vFill), vTint, line);
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
          #include <fog_fragment>
        }
      `,
      fog: true,
      toneMapped: false,
    });
    mat.uniforms.uBg.value = roomColor;
    mat.uniforms.uPx = uPxBox;

    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false;
  }

  set(i: number, x: number, y: number, z: number, sx: number, sy: number, sz: number) {
    this.pos.setXYZ(i, x, y, z);
    this.size.setXYZ(i, sx, sy, sz);
  }

  hide(i: number) {
    this.size.setXYZ(i, 0, 0, 0);
  }

  color(i: number, c: THREE.Color, fill = 0) {
    this.tint.setXYZ(i, c.r, c.g, c.b);
    this.fillA.setX(i, fill);
  }

  /** Blend between two colours, for a box changing state. */
  blend(i: number, a: THREE.Color, b: THREE.Color, k: number, fill = 0) {
    this.tint.setXYZ(i, a.r + (b.r - a.r) * k, a.g + (b.g - a.g) * k, a.b + (b.b - a.b) * k);
    this.fillA.setX(i, fill);
  }

  commit() {
    this.pos.needsUpdate = true;
    this.size.needsUpdate = true;
    this.tint.needsUpdate = true;
    this.fillA.needsUpdate = true;
  }
}

/**
 * Many soft lights in one draw call: packets, pulses, pings. Each has a position,
 * a size in world units and a brightness. With `ring` they are drawn as circles instead.
 */
export class Glows {
  points: THREE.Points;
  private pos: THREE.BufferAttribute;
  private sz: THREE.BufferAttribute;
  private al: THREE.BufferAttribute;

  constructor(
    readonly max: number,
    color: THREE.Color,
    ring = false,
  ) {
    const g = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(max * 3), 3);
    this.sz = new THREE.BufferAttribute(new Float32Array(max), 1);
    this.al = new THREE.BufferAttribute(new Float32Array(max), 1);
    for (const a of [this.pos, this.sz, this.al]) a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos);
    g.setAttribute('aSize', this.sz);
    g.setAttribute('aAlpha', this.al);

    const mat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: color }, uScale: uPointScale },
      defines: ring ? { RING: '' } : {},
      vertexShader: /* glsl */ `
        attribute float aSize;
        attribute float aAlpha;
        uniform float uScale;
        varying float vA;
        void main() {
          vA = aAlpha;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = aAlpha > 0.0 ? clamp(aSize * uScale / max(-mv.z, 1.0), 0.0, 220.0) : 0.0;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        varying float vA;
        void main() {
          float r = length(gl_PointCoord - 0.5) * 2.0;
          #ifdef RING
            float a = smoothstep(0.74, 0.86, r) * (1.0 - smoothstep(0.9, 1.0, r));
          #else
            float a = 1.0 - smoothstep(0.0, 1.0, r);
            a = a * a + 0.6 * (1.0 - smoothstep(0.0, 0.28, r));
          #endif
          gl_FragColor = vec4(uColor, min(1.0, a) * vA);
          #include <colorspace_fragment>
        }
      `,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    this.points = new THREE.Points(g, mat);
    this.points.frustumCulled = false;
  }

  set(i: number, x: number, y: number, z: number, size: number, alpha: number) {
    this.pos.setXYZ(i, x, y, z);
    this.sz.setX(i, size);
    this.al.setX(i, alpha);
  }

  hide(i: number) {
    this.al.setX(i, 0);
  }

  commit() {
    this.pos.needsUpdate = true;
    this.sz.needsUpdate = true;
    this.al.needsUpdate = true;
  }
}
