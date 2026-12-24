import type { Keys, Keys3, V3 } from '../film/kf';
import { PHONE, SEA, WAREHOUSE } from './shared';

/**
 * The camera script. Each entry is a keyframe on the film timeline:
 * where the camera stands, what it looks at, and where on screen the subject sits.
 *
 * sx / sy shift the lens instead of turning the camera, so the subject can stand
 * beside the caption without perspective distortion (sx > 0: subject to the right,
 * sy > 0: subject higher). `fit` says how far the camera may back off on upright screens.
 * There the subject is centred in the space above the caption; `up` lifts it a little more,
 * for a subject that hangs below the point the camera looks at.
 */
interface Shot {
  t: number;
  p: V3;
  l: V3;
  fov?: number;
  sx?: number;
  sy?: number;
  fit?: number;
  up?: number;
}

const W = WAREHOUSE;
const P = PHONE;
const S = SEA;
const at = (o: { x: number; y: number; z: number }, x: number, y: number, z: number): V3 => [o.x + x, o.y + y, o.z + z];

const SHOTS: Shot[] = [
  // Card room: the badge on its lanyard.
  { t: 0, p: [0, 16, 402], l: [0, 16, 0], sx: 0.225, sy: 0.0, fit: 1, up: 0.05 },
  { t: 0.7, p: [0, 16, 402], l: [0, 16, 0], sx: 0.225, sy: 0.0, fit: 1, up: 0.05 },
  // It comes off the lanyard and closer.
  { t: 1.55, p: [0, 2, 318], l: [0, 2, 0], sx: 0.19, sy: 0.0, fit: 1 },
  { t: 2.3, p: [0, 4, 330], l: [0, 0, 0], sx: 0.19, sy: 0.0, fit: 1 },
  // Mask room: back off as the case opens.
  { t: 3.05, p: [10, 34, 380], l: [6, 0, 8], sx: 0.18, sy: 0.0, fit: 1 },
  { t: 3.66, p: [56, 118, 560], l: [36, -2, 24], sx: 0.1, sy: -0.03, fit: 1.2 },
  { t: 4.34, p: [70, 128, 540], l: [36, -2, 24], sx: 0.1, sy: -0.03, fit: 1.2 },
  // Down onto the board.
  { t: 4.98, p: [44, 40, 104], l: [2, 3, -6], fov: 30, sx: 0.04, sy: 0.05, fit: 0.5 },
  { t: 5.62, p: [26, 30, 78], l: [0, 4, -24], fov: 30, sx: 0.02, sy: 0.05, fit: 0.5 },
  // Lift off with the packets, across to the warehouse.
  { t: 5.84, p: [14, 27, 22], l: [0, 9, -46], fov: 30, sx: 0, sy: 0.04, fit: 0.3 },
  { t: 5.98, p: [4, 40, -18], l: [0, 56, -420], fov: 32, sx: 0, sy: 0, fit: 0 },
  { t: 6.3, p: at(W, -700, 2900, 6100), l: at(W, -300, 300, 300), fov: 30, sx: 0.1, sy: 0.04, fit: 0.6 },
  // The warehouse, seen from the receiving side.
  { t: 6.8, p: at(W, -3136, 2683, 5353), l: at(W, 150, 330, 0), fov: 28, sx: 0.21, sy: 0.05, fit: 1.2 },
  { t: 7.84, p: at(W, -2659, 2471, 5459), l: at(W, 150, 330, 0), fov: 28, sx: 0.21, sy: 0.0, fit: 1.2 },
  // Closer: the gate and the aisles.
  { t: 8.12, p: at(W, -2000, 1050, 2900), l: at(W, -250, 330, 100), fov: 28, sx: 0.19, sy: 0.0, fit: 1.1 },
  { t: 8.78, p: at(W, -1700, 950, 2750), l: at(W, -200, 340, 100), fov: 28, sx: 0.19, sy: 0.0, fit: 1.1 },
  // Up: the warehouse becomes one point of the network.
  { t: 9.14, p: at(W, 1200, 7800, 9400), l: at(W, -300, 0, -900), fov: 28, sx: 0.14, sy: 0.0, fit: 1.1 },
  { t: 9.7, p: at(W, 500, 8500, 9800), l: at(W, -300, 0, -900), fov: 28, sx: 0.14, sy: 0.0, fit: 1.1 },
  // The online shop stands at the edge of it.
  { t: 10.02, p: at(W, 6050, 2900, 7550), l: at(W, 3100, 620, 2500), fov: 28, sx: -0.19, sy: 0.0, fit: 1.1 },
  { t: 10.58, p: at(W, 5800, 2750, 7200), l: at(W, 3100, 620, 2500), fov: 28, sx: -0.19, sy: 0.0, fit: 1.1 },
  // Low and wide over the stores while the payments come in.
  { t: 10.88, p: at(W, 4600, 2300, 7200), l: at(W, 300, 900, -1700), fov: 30, sx: 0.0, sy: 0.2, fit: 0.8 },
  { t: 11.38, p: at(W, 5200, 2100, 6600), l: at(W, 700, 900, -1900), fov: 30, sx: 0.0, sy: 0.2, fit: 0.8 },
  // One customer's phone.
  { t: 11.74, p: at(P, 520, 1000, 4180), l: at(P, 0, 800, 0), fov: 28, sx: 0.17, sy: 0.0, fit: 1.1 },
  { t: 12.56, p: at(P, -320, 960, 4000), l: at(P, 0, 800, 0), fov: 28, sx: 0.17, sy: 0.0, fit: 1.1 },
  // Out to the water.
  { t: 12.9, p: at(S, 1800, 900, 3300), l: at(S, -200, 250, 0), fov: 28, sx: 0.18, sy: -0.03, fit: 1.1 },
  { t: 13.52, p: at(S, 1750, 850, 3350), l: at(S, 0, 250, 0), fov: 28, sx: 0.18, sy: -0.03, fit: 1.1 },
  // From above: the course between the buoys.
  { t: 13.8, p: at(S, 1014, 4300, 2700), l: at(S, 514, 0, -100), fov: 28, sx: 0.2, sy: 0.0, fit: 1.1 },
  { t: 14.34, p: at(S, 814, 4500, 2450), l: at(S, 514, 0, -100), fov: 28, sx: 0.2, sy: 0.0, fit: 1.1 },
  { t: 14.45, p: at(S, 764, 5200, 2450), l: at(S, 514, 0, -100), fov: 28, sx: 0.2, sy: 0.0, fit: 1.1 },
  // Cut, inside the white, back to the badge.
  { t: 14.46, p: [0, 16, 402], l: [0, 16, 0], fov: 28, sx: 0.225, sy: 0.0, fit: 1 },
  { t: 15, p: [0, 16, 402], l: [0, 16, 0], fov: 28, sx: 0.225, sy: 0.0, fit: 1 },
];

export const CAM_POS: Keys3 = SHOTS.map((s) => [s.t, s.p] as const);
export const CAM_LOOK: Keys3 = SHOTS.map((s) => [s.t, s.l] as const);
export const CAM_FOV: Keys = SHOTS.map((s) => [s.t, s.fov ?? 28] as const);
export const CAM_SX: Keys = SHOTS.map((s) => [s.t, s.sx ?? 0] as const);
export const CAM_SY: Keys = SHOTS.map((s) => [s.t, s.sy ?? 0] as const);
export const CAM_FIT: Keys = SHOTS.map((s) => [s.t, s.fit ?? 1] as const);
export const CAM_UP: Keys = SHOTS.map((s) => [s.t, s.up ?? 0] as const);

/** Fog: everything fades into the room colour between `near` and `far`. */
export const FOG_NEAR: Keys = [
  [4.4, 3000],
  [5.0, 150],
  [5.9, 170],
  [6.5, 2600],
  [8.8, 2600],
  [9.2, 9000],
  [9.7, 9000],
  [10.05, 4200],
  [10.6, 4200],
  [10.9, 5200],
  [11.4, 5200],
  [11.72, 3000],
  [12.56, 3000],
  [12.9, 2900],
  [14.3, 3400],
  [14.44, 30],
  [14.47, 3000],
];

export const FOG_FAR: Keys = [
  [4.4, 12000],
  [5.0, 560],
  [5.9, 900],
  [6.5, 10500],
  [8.8, 10500],
  [9.2, 36000],
  [9.7, 36000],
  [10.05, 22000],
  [10.6, 22000],
  [10.9, 26000],
  [11.4, 26000],
  [11.72, 9500],
  [12.56, 9500],
  [12.9, 11000],
  [14.3, 12000],
  [14.44, 700],
  [14.47, 12000],
];

export const CAM_NEAR: Keys = [
  [5.9, 4],
  [6.3, 40],
  [14.44, 40],
  [14.46, 4],
];
