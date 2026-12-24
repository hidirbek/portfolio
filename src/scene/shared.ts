import * as THREE from 'three';
import { room } from '../film/rooms';

/**
 * Colours and uniforms that every part of the scene shares.
 * They are single objects, mutated once per frame, so a material that holds a
 * reference to one of them follows the room without being touched again.
 */
export const roomColor = new THREE.Color('#F3F4F0'); // background, fog, and the faces of line drawings
export const inkColor = new THREE.Color('#1B1D1E'); // lines
export const dimColor = new THREE.Color('#8A8C8A'); // quieter lines
export const accentColor = new THREE.Color('#1B2FD1');

export const uDpr = { value: 1 };
export const uTime = { value: 0 };
/** Device pixels per world unit at distance 1: turns a world size into a point size. Set by the rig. */
export const uPointScale = { value: 1000 };

const srgb = (c: THREE.Color, rgb: readonly number[]) =>
  c.setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, THREE.SRGBColorSpace);

export function syncRoom() {
  srgb(roomColor, room.bg);
  srgb(inkColor, room.ink);
  srgb(accentColor, room.accent);
  dimColor.copy(roomColor).lerp(inkColor, 0.4);
}

/** Where the sets stand in the world. One unit is a millimetre of the badge. */
export const GROUND_Y = -420;
export const WAREHOUSE = new THREE.Vector3(0, GROUND_Y, -5600);
export const PHONE = new THREE.Vector3(5200, GROUND_Y, -8200);
export const SEA = new THREE.Vector3(15500, GROUND_Y, -8200);

/** Soft round glow, drawn once. */
let glowTex: THREE.Texture | null = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const s = 128;
  const cv = document.createElement('canvas');
  cv.width = cv.height = s;
  const g = cv.getContext('2d')!;
  const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.18, 'rgba(255,255,255,0.85)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.22)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, s, s);
  glowTex = new THREE.CanvasTexture(cv);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  return glowTex;
}

/** Thin circle, for radio waves. */
let ringTex: THREE.Texture | null = null;
export function ringTexture() {
  if (ringTex) return ringTex;
  const s = 256;
  const cv = document.createElement('canvas');
  cv.width = cv.height = s;
  const g = cv.getContext('2d')!;
  g.strokeStyle = '#fff';
  g.lineWidth = 5;
  g.beginPath();
  g.arc(s / 2, s / 2, s / 2 - 6, 0, Math.PI * 2);
  g.stroke();
  ringTex = new THREE.CanvasTexture(cv);
  ringTex.colorSpace = THREE.SRGBColorSpace;
  return ringTex;
}

export function glowSprite(color: THREE.ColorRepresentation, size: number, additive = true) {
  const mat = new THREE.SpriteMaterial({
    map: glowTexture(),
    color,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    toneMapped: false,
    fog: false,
  });
  const s = new THREE.Sprite(mat);
  s.scale.setScalar(size);
  return s;
}
