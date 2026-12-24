/**
 * The film is FILM_LEN screens of scroll long. Film time `t` is measured in screens:
 * t = 3.5 means the visitor has scrolled three and a half viewport heights.
 * Text beats and every 3D move are placed on this one timeline.
 */
export const FILM_LEN = 15;

export type BeatId =
  | 'hero'
  | 'about'
  | 'badge'
  | 'hardware'
  | 'firmware'
  | 'retail'
  | 'wms1'
  | 'wms2'
  | 'wms3'
  | 'shop'
  | 'money'
  | 'loyalty'
  | 'usv1'
  | 'usv2'
  | 'outro';

/** [from, to] of each text beat. */
export const BEAT: Record<BeatId, readonly [number, number]> = {
  hero: [-1, 0.95],
  about: [1.08, 2.02],
  badge: [2.14, 3.16],
  hardware: [3.3, 4.5],
  firmware: [4.78, 5.92],
  retail: [6.12, 6.96],
  wms1: [7.08, 7.88],
  wms2: [8.0, 8.8],
  wms3: [8.92, 9.72],
  shop: [9.88, 10.6],
  money: [10.72, 11.38],
  loyalty: [11.54, 12.58],
  usv1: [12.8, 13.54],
  usv2: [13.66, 14.34],
  outro: [14.62, 16],
};

export type ChapterId = 'intro' | 'badge' | 'retail' | 'usv';

/** Chapters for the playhead at the bottom of the screen. */
export const CHAPTERS: readonly { id: ChapterId; from: number; to: number }[] = [
  { id: 'intro', from: 0, to: 2.08 },
  { id: 'badge', from: 2.08, to: 6.04 },
  { id: 'retail', from: 6.04, to: 12.7 },
  { id: 'usv', from: 12.7, to: FILM_LEN },
];

/** Where the three rooms change. */
export const ROOM = {
  toMask: [1.96, 2.28] as const,
  toBlue: [5.96, 6.56] as const,
  toCard: [14.32, 14.78] as const,
};

/** Fade-in and fade-out length of a beat, in screens. The hero leaves slowly. */
export const FADE: Partial<Record<BeatId, readonly [number, number]>> = {
  hero: [0.2, 0.42],
  retail: [0.2, 0.14],
};
export const FADE_DEFAULT: readonly [number, number] = [0.17, 0.12];

/** Progress of the firmware beat (0 … 1) at which each of the five pipeline steps lights up. */
export const FW_STEPS: readonly number[] = [0.12, 0.29, 0.46, 0.63, 0.8];
/** Film time of firmware-beat progress p. */
export const fwTime = (p: number) => BEAT.firmware[0] + (BEAT.firmware[1] - BEAT.firmware[0]) * p;
