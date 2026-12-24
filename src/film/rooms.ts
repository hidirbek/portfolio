import { ROOM } from './timeline';
import { ease } from './kf';

/**
 * The film passes through three rooms. Each one is a material from the work itself:
 * the white of the name card, the green of the circuit board's solder mask,
 * and the blue of an engineering drawing.
 */
export type RGB = readonly [number, number, number];

export const CARD: RGB = [243, 244, 240];
export const MASK: RGB = [14, 59, 44];
export const BLUE: RGB = [27, 47, 209];

const INK_DARK: RGB = [27, 29, 30];
const INK_LIGHT: RGB = [243, 244, 240];

const ACCENT_CARD: RGB = [27, 47, 209];
const ACCENT_MASK: RGB = [224, 182, 85];
const ACCENT_BLUE: RGB = [255, 211, 56];

export type RoomId = 'card' | 'mask' | 'blue';

export interface RoomState {
  bg: [number, number, number];
  ink: RGB;
  accent: RGB;
  dark: boolean;
  id: RoomId;
  /** How much of each room is in the mix, 0 … 1. */
  card: number;
  mask: number;
  blue: number;
}

export const room: RoomState = {
  bg: [CARD[0], CARD[1], CARD[2]],
  ink: INK_DARK,
  accent: ACCENT_CARD,
  dark: false,
  id: 'card',
  card: 1,
  mask: 0,
  blue: 0,
};

/** Work out the room for film time t. Returns the shared `room` object. */
export function roomAt(t: number): RoomState {
  const a = ease(t, ROOM.toMask[0], ROOM.toMask[1]);
  const b = ease(t, ROOM.toBlue[0], ROOM.toBlue[1]);
  const c = ease(t, ROOM.toCard[0], ROOM.toCard[1]);

  room.mask = a * (1 - b);
  room.blue = b * (1 - c);
  room.card = 1 - room.mask - room.blue;

  for (let i = 0; i < 3; i++) {
    room.bg[i] = CARD[i] * room.card + MASK[i] * room.mask + BLUE[i] * room.blue;
  }

  const lum = (0.2126 * room.bg[0] + 0.7152 * room.bg[1] + 0.0722 * room.bg[2]) / 255;
  room.dark = lum < 0.42;
  room.ink = room.dark ? INK_LIGHT : INK_DARK;

  room.id = room.card >= 0.5 ? 'card' : room.mask >= room.blue ? 'mask' : 'blue';
  room.accent = room.id === 'card' ? ACCENT_CARD : room.id === 'mask' ? ACCENT_MASK : ACCENT_BLUE;
  return room;
}

let lastBg = '';
let lastId = '';
let lastDark: boolean | null = null;

/** Write the room into CSS variables, only when something changed. */
export function applyRoom(t: number) {
  const r = roomAt(t);
  const root = document.documentElement;
  const bg = `${Math.round(r.bg[0])}, ${Math.round(r.bg[1])}, ${Math.round(r.bg[2])}`;
  if (bg !== lastBg) {
    lastBg = bg;
    root.style.setProperty('--bg-rgb', bg);
  }
  if (r.dark !== lastDark) {
    lastDark = r.dark;
    root.style.setProperty('--ink-rgb', r.ink.join(', '));
    root.dataset.dark = r.dark ? '1' : '0';
  }
  if (r.id !== lastId) {
    lastId = r.id;
    root.style.setProperty('--accent-rgb', r.accent.join(', '));
    root.dataset.room = r.id;
    // The browser chrome on phones follows the room once it has settled.
    const settled = r.id === 'card' ? CARD : r.id === 'mask' ? MASK : BLUE;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', `rgb(${settled[0]}, ${settled[1]}, ${settled[2]})`);
  }
}
