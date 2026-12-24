import type { Vector3 } from 'three';
import { clamp, ease, smooth, span } from '../film/kf';
import { SEA } from './shared';

/**
 * The boat's route across the test course, as a pure function of film time.
 * The sea set draws it and the camera follows it, so both read it from here.
 */
export const USV_FROM = 12.62;
export const USV_TO = 14.5;

/** The stretch of course that is drawn, along x (relative to the sea centre). */
const X0 = -2400;
const X1 = 5400;

/** Length of the drawn course. */
export const COURSE = X1 - X0;

/** Gate spacing and how far the boat swings to either side. */
const GATE = 1200;
const FIRST = 1100;
const SWING = 270;

/** Buoys, relative to the sea centre: open water first, then a slalom. */
export const BUOYS: readonly (readonly [number, number])[] = [
  [FIRST, 430],
  [FIRST + GATE, -430],
  [FIRST + GATE * 2, 430],
  [FIRST + GATE * 3, -430],
];

/** Boat position on the water plane, relative to the sea centre, for progress u = 0 … 1 along the drawn course. */
export function routeAt(u: number, out: { x: number; z: number }) {
  const x = X0 + u * (X1 - X0);
  // Straight at first, then a swing through the gates: each buoy is passed on its far side.
  const into = smooth(clamp((x - (FIRST - GATE)) / GATE));
  out.x = x;
  out.z = -Math.cos(((x - FIRST) / GATE) * Math.PI) * SWING * into;
  return out;
}

/** Route progress at film time t: the boat idles in, then opens the throttle towards the gates. */
export function usvProgress(t: number) {
  const s = span(t, USV_FROM, USV_TO);
  const x = -1300 + 2000 * s + 2700 * s * s * s;
  return (x - X0) / (X1 - X0);
}

const tmp = { x: 0, z: 0 };

/** How far the camera should travel with the boat (not all the way: the boat still moves in frame). */
export function usvFollow(t: number, out: Vector3) {
  const wgt = ease(t, 12.56, 12.9) * (1 - ease(t, 14.44, 14.46));
  if (wgt <= 0) return out.set(0, 0, 0);
  routeAt(usvProgress(t), tmp);
  return out.set(tmp.x * 0.72 * wgt, 0, tmp.z * 0.4 * wgt);
}

export const seaX = (x: number) => SEA.x + x;
export const seaZ = (z: number) => SEA.z + z;
