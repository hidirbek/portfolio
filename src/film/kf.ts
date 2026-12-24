import type { Vector3 } from 'three';

/** Small keyframe toolkit. Every animation in the film is a pure function of film time. */

export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (x: number) => x * x * (3 - 2 * x);
export const smoother = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
export const linear = (x: number) => x;
export const outCubic = (x: number) => 1 - Math.pow(1 - x, 3);
export const inCubic = (x: number) => x * x * x;
export const outBack = (x: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

/** 0 → 1 while t goes from a to b, clamped outside. */
export const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
/** Eased 0 → 1 while t goes from a to b. */
export const ease = (t: number, a: number, b: number) => smooth(span(t, a, b));
/** 0 → 1 → 0 window: rises over `fi` after a, falls over `fo` before b. */
export const win = (t: number, a: number, b: number, fi = 0.15, fo = fi) =>
  Math.min(ease(t, a, a + fi), 1 - ease(t, b - fo, b));

export type Keys = readonly (readonly [number, number])[];

/** Piecewise track through [time, value] keys, eased between neighbours. */
export function track(t: number, keys: Keys, easing: (x: number) => number = smooth): number {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const k1 = keys[i];
    if (t <= k1[0]) {
      const k0 = keys[i - 1];
      return k0[1] + (k1[1] - k0[1]) * easing((t - k0[0]) / (k1[0] - k0[0]));
    }
  }
  return keys[keys.length - 1][1];
}

export type V3 = readonly [number, number, number];
export type Keys3 = readonly (readonly [number, V3])[];

/** Same as `track` for 3D points; writes into `out`. */
export function track3(t: number, keys: Keys3, out: Vector3, easing: (x: number) => number = smooth): Vector3 {
  if (t <= keys[0][0]) return out.set(keys[0][1][0], keys[0][1][1], keys[0][1][2]);
  for (let i = 1; i < keys.length; i++) {
    const k1 = keys[i];
    if (t <= k1[0]) {
      const k0 = keys[i - 1];
      const e = easing((t - k0[0]) / (k1[0] - k0[0]));
      return out.set(
        k0[1][0] + (k1[1][0] - k0[1][0]) * e,
        k0[1][1] + (k1[1][1] - k0[1][1]) * e,
        k0[1][2] + (k1[1][2] - k0[1][2]) * e,
      );
    }
  }
  const last = keys[keys.length - 1][1];
  return out.set(last[0], last[1], last[2]);
}

/** Deterministic pseudo-random numbers, so every visitor sees the same film. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = Math.imul(s ^ (s >>> 15), 1 | s);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
