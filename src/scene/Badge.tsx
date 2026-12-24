import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { PROFILE, type Content, type HardwareTag } from '../content';
import { film, markReady } from '../film/clock';
import { clamp, ease, inCubic, outCubic, smooth, span, track, type Keys } from '../film/kf';
import { anchor } from './anchors';
import { BEAT, FW_STEPS } from '../film/timeline';
import { glowSprite, ringTexture } from './shared';
import { Trace } from './trace';

/**
 * The audio badge, loaded from the real board and case model (units: millimetres,
 * front of the badge towards +Z). The file is a flat list of meshes; here they are
 * sorted into the layers that come apart in the film.
 */
type PartId = 'front' | 'back' | 'screws' | 'battery' | 'pcb' | 'button' | 'card' | 'lanyard';
const PART_IDS: PartId[] = ['front', 'back', 'screws', 'battery', 'pcb', 'button', 'card', 'lanyard'];

function partOf(name: string): PartId {
  if (name.startsWith('plata') || name.startsWith('qism')) return 'pcb';
  if (name === 'korpus_orqa') return 'back';
  if (name === 'vint') return 'screws';
  if (name === 'batareya' || name === 'bat_pcm' || name === 'vilka' || name.startsWith('sim_')) return 'battery';
  if (name === 'tugma') return 'button';
  if (name === 'karta') return 'card';
  if (name === 'tasma') return 'lanyard';
  return 'front';
}

/** Board coordinates (KiCad, mm) to model coordinates. */
const pcb = (x: number, y: number, z = 1.2): [number, number, number] => [-7.425 - x, 41.45 - y, 2.925 - z];

/** Centre of the board in model space, and how far the board layer moves in the exploded view. */
const PCB_OUT = -46;
const PCB_CENTRE = new THREE.Vector3(-18.425, -4.55, 2.17 + PCB_OUT);

const CARD_W = 1080;
const CARD_H = 1712;

/** The printed name card. Redrawn when the language changes. */
function drawCard(cv: HTMLCanvasElement, card: Content['card'], photo: HTMLImageElement | null) {
  const c = cv.getContext('2d');
  if (!c) return;
  const display = '"Sofia Sans Extra Condensed Variable", "Arial Narrow", sans-serif';
  const data = '"Sofia Sans Condensed Variable", "Arial Narrow", sans-serif';
  c.clearRect(0, 0, CARD_W, CARD_H);
  c.save();
  c.beginPath();
  c.roundRect(0, 0, CARD_W, CARD_H, 64);
  c.clip();
  c.fillStyle = '#F8F8F5';
  c.fillRect(0, 0, CARD_W, CARD_H);

  const photoH = 1004;
  if (photo && photo.naturalWidth > 0) {
    const s = photo.naturalWidth;
    c.drawImage(photo, 0, 0, s, (s * photoH) / CARD_W, 0, 0, CARD_W, photoH);
  } else {
    c.fillStyle = '#DCEAF1';
    c.fillRect(0, 0, CARD_W, photoH);
  }

  const fit = (text: string, weight: number, family: string, max: number, maxW: number) => {
    let size = max;
    c.font = `${weight} ${size}px ${family}`;
    while (c.measureText(text).width > maxW && size > 40) {
      size -= 4;
      c.font = `${weight} ${size}px ${family}`;
    }
    return size;
  };

  c.textBaseline = 'alphabetic';
  c.fillStyle = '#1B1D1E';
  const longer = card.first.length >= card.last.length ? card.first : card.last;
  const size = fit(longer, 800, display, 218, 940);
  c.fillText(card.first, 68, 1200);
  c.fillText(card.last, 68, 1200 + size * 0.86);

  c.fillStyle = '#1B2FD1';
  c.fillRect(0, 1478, CARD_W, CARD_H - 1478);
  c.fillStyle = '#FFFFFF';
  fit(card.role, 600, data, 98, 940);
  c.fillText(card.role, 70, 1628);
  c.restore();
}

interface Pulse {
  sprite: THREE.Sprite;
  trace: Trace;
  phase: number;
  group: 'mic' | 'sd';
}

interface Built {
  pivot: THREE.Group;
  parts: Record<PartId, THREE.Group>;
  cardCanvas: HTMLCanvasElement;
  cardTex: THREE.CanvasTexture;
  recLights: THREE.MeshStandardMaterial[];
  recGlow: THREE.Sprite;
  levelGlows: THREE.Sprite[];
  pulses: Pulse[];
  chip: THREE.Sprite;
  rings: THREE.Sprite[];
}

const builtFor = new WeakMap<THREE.Object3D, Built>();

function build(scene: THREE.Object3D): Built {
  const cached = builtFor.get(scene);
  if (cached) return cached;

  const pivot = new THREE.Group();
  const parts = {} as Record<PartId, THREE.Group>;
  for (const id of PART_IDS) {
    const g = new THREE.Group();
    g.name = id;
    parts[id] = g;
    pivot.add(g);
  }

  const meshes: THREE.Mesh[] = [];
  scene.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh);
  });

  const recLights: THREE.MeshStandardMaterial[] = [];
  let strap: THREE.Mesh | null = null;

  for (const m of meshes) {
    const name = m.name;
    // Every mesh is a direct child of the file's root, so its own position and scale are all it needs.
    parts[partOf(name)].add(m);
    m.castShadow = true;
    const mat = m.material as THREE.MeshStandardMaterial;
    mat.envMapIntensity = name.startsWith('nur_') ? 0 : name === 'tasma' ? 0.35 : name.startsWith('korpus') ? 0.62 : 0.9;

    if (name === 'nur_yozuv' || name === 'qism_ledq') {
      // Recording light: red, and it blinks.
      mat.emissive = new THREE.Color(name === 'qism_ledq' ? 0xff4030 : 0xff1408);
      mat.emissiveIntensity = name === 'qism_ledq' ? 1.3 : 0.9;
      if (name === 'nur_yozuv') mat.color.set(0x300403);
      recLights.push(mat);
    } else if (name === 'nur_daraja' || name === 'qism_ledy') {
      // Battery level: green.
      mat.emissive = new THREE.Color(name === 'qism_ledy' ? 0x2fe060 : 0x16b848);
      mat.emissiveIntensity = name === 'qism_ledy' ? 1.3 : 0.9;
      if (name === 'nur_daraja') mat.color.set(0x03200a);
    } else if (name === 'nur_zaryad') {
      // Charging light: off, the badge is not on its charger.
      mat.color.set(0x1a0606);
    } else if (name === 'tasma') {
      mat.color.set('#1B2FD1');
      mat.roughness = 0.8;
      strap = m;
    } else if (name === 'karta') {
      m.receiveShadow = true;
    }
  }

  // The modelled lanyard stops just above the case. Continue both of its layers up and out of frame.
  if (strap) {
    const s = strap as THREE.Mesh;
    s.updateMatrix();
    const attr = s.geometry.getAttribute('position');
    const v = new THREE.Vector3();
    let top = -Infinity;
    for (let i = 0; i < attr.count; i++) {
      v.fromBufferAttribute(attr, i).applyMatrix4(s.matrix);
      top = Math.max(top, v.y);
    }
    const zs: number[] = [];
    let x0 = Infinity;
    let x1 = -Infinity;
    for (let i = 0; i < attr.count; i++) {
      v.fromBufferAttribute(attr, i).applyMatrix4(s.matrix);
      if (v.y > top - 0.4) {
        zs.push(v.z);
        x0 = Math.min(x0, v.x);
        x1 = Math.max(x1, v.x);
      }
    }
    zs.sort((a, b) => a - b);
    let cut = 0;
    let gap = -1;
    for (let i = 1; i < zs.length; i++) {
      if (zs[i] - zs[i - 1] > gap) {
        gap = zs[i] - zs[i - 1];
        cut = i;
      }
    }
    const layers = gap > 0.3 ? [zs.slice(0, cut), zs.slice(cut)] : [zs];
    const length = 1500;
    for (const layer of layers) {
      if (!layer.length) continue;
      const za = layer[0];
      const zb = layer[layer.length - 1];
      const ribbon = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, length, Math.max(0.5, zb - za)), s.material);
      ribbon.position.set((x0 + x1) / 2, top + length / 2 - 0.3, (za + zb) / 2);
      ribbon.castShadow = true;
      parts.lanyard.add(ribbon);
    }
  }

  // The printed face of the name card.
  const cardCanvas = document.createElement('canvas');
  cardCanvas.width = CARD_W;
  cardCanvas.height = CARD_H;
  const cardTex = new THREE.CanvasTexture(cardCanvas);
  cardTex.colorSpace = THREE.SRGBColorSpace;
  cardTex.anisotropy = 8;
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(54, 85.6),
    new THREE.MeshPhysicalMaterial({
      map: cardTex,
      roughness: 0.46,
      metalness: 0,
      clearcoat: 0.45,
      clearcoatRoughness: 0.3,
      alphaTest: 0.5,
      envMapIntensity: 0.9,
    }),
  );
  face.position.set(0, -5.375, 5.635 + 0.035);
  face.receiveShadow = true;
  parts.card.add(face);

  // Status lights seen from outside: a red halo by the recording window, green ones by the level windows.
  const recGlow = glowSprite(0xff3a22, 7);
  recGlow.position.set(-31.75, -15.35, 0.78);
  parts.front.add(recGlow);
  const levelGlows = [-3.67, 0, 3.67].map((dy) => {
    const g = glowSprite(0x35e070, 5.2);
    g.position.set(-31.75, -36.25 + dy, 0.78);
    parts.front.add(g);
    return g;
  });

  // Signals on the board: microphones to the processor, processor to the memory card.
  const z = 1.05;
  const traces = {
    mic1: new Trace([pcb(19.9, 22.7, z), pcb(19.9, 18.6, z), pcb(16.4, 15.1, z), pcb(16.4, 10.5, z)]),
    mic2: new Trace([pcb(19.9, 85, z), pcb(17.4, 82.5, z), pcb(17.4, 21.6, z), pcb(14.2, 18.4, z), pcb(14.2, 10.5, z)]),
    sd: new Trace([pcb(9.2, 13.2, z), pcb(9.2, 25.4, z), pcb(12.4, 28.6, z), pcb(13.6, 30.6, z)]),
  };
  const pulses: Pulse[] = [];
  const addPulses = (trace: Trace, n: number, group: Pulse['group'], size: number) => {
    for (let i = 0; i < n; i++) {
      const sprite = glowSprite(0xffdc8a, size);
      sprite.visible = false;
      parts.pcb.add(sprite);
      pulses.push({ sprite, trace, phase: i / n, group });
    }
  };
  addPulses(traces.mic1, 3, 'mic', 3.1);
  addPulses(traces.mic2, 5, 'mic', 3.1);
  addPulses(traces.sd, 3, 'sd', 3.4);

  // The processor lights up while it works.
  const chip = glowSprite(0xffd27a, 30);
  chip.position.set(...pcb(12, 9, 4.9));
  chip.visible = false;
  parts.pcb.add(chip);

  // Radio waves from the antenna end of the module.
  const rings = [0, 1, 2].map(() => {
    const mat = new THREE.SpriteMaterial({
      map: ringTexture(),
      color: 0xffdc8a,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      fog: false,
    });
    const s = new THREE.Sprite(mat);
    s.position.set(...pcb(12, 0.9, 4.6));
    s.visible = false;
    parts.pcb.add(s);
    return s;
  });

  const built: Built = { pivot, parts, cardCanvas, cardTex, recLights, recGlow, levelGlows, pulses, chip, rings };
  builtFor.set(scene, built);
  return built;
}

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
let loading: Promise<THREE.Object3D> | null = null;
const loadBadge = () => (loading ??= loader.loadAsync('/models/badge.glb').then((g) => g.scene));

/** Rotation about the vertical axis: a quarter turn past the front, round to the back, then square for the close-up. */
const YAW: Keys = [
  [0, 0.26],
  [1.12, 0.26],
  [2.3, Math.PI + 0.62],
  [3.1, Math.PI + 0.7],
  [3.66, Math.PI + 1.0],
  [4.34, Math.PI + 0.86],
  [4.96, Math.PI],
];
const PITCH: Keys = [
  [2.4, 0],
  [3.6, 0.2],
  [4.34, 0.2],
  [4.96, -Math.PI / 2],
];

/** Where each callout touches the hardware: [layer, point in model space]. */
const HW_ANCHORS: Record<HardwareTag, [PartId, [number, number, number]]> = {
  esp: ['pcb', pcb(12, 7, 4.8)],
  mic1: ['pcb', pcb(19.9, 22.7, 2.7)],
  sd: ['pcb', pcb(14, 32, 3.1)],
  button: ['button', [-33.2, -8.15, 0.6]],
  usb: ['pcb', pcb(12.5, 90.5, 4.9)],
  mic2: ['pcb', pcb(19.9, 85, 2.7)],
  battery: ['battery', [14, -8, -3.7]],
  card: ['card', [8, 20, 5.7]],
};
const HW_ORDER: HardwareTag[] = ['esp', 'mic1', 'sd', 'button', 'battery', 'card', 'mic2', 'usb'];

const HANG_Y = 640;

export function Badge({ card }: { card: Content['card'] }) {
  const [scene, setScene] = useState<THREE.Object3D | null>(null);
  const built = useMemo(() => (scene ? build(scene) : null), [scene]);
  const photo = useRef<HTMLImageElement | null>(null);

  const swing = useMemo(() => new THREE.Group(), []);
  const root = useMemo(() => new THREE.Group(), []);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    swing.position.set(0, HANG_Y, 0);
    swing.add(root);
    swing.visible = false;
  }, [swing, root]);

  useEffect(() => {
    let alive = true;
    loadBadge()
      .then((s) => alive && setScene(s))
      .catch(() => markReady());
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!built) return;
    root.add(built.pivot);
    markReady();
    return () => {
      root.remove(built.pivot);
    };
  }, [built, root]);

  // Print the card: once straight away, again when the photo and the fonts have arrived.
  useEffect(() => {
    if (!built) return;
    let alive = true;
    const paint = () => {
      if (!alive) return;
      drawCard(built.cardCanvas, card, photo.current);
      built.cardTex.needsUpdate = true;
    };
    paint();
    if (!photo.current) {
      const img = new Image();
      img.onload = () => {
        photo.current = img;
        paint();
      };
      img.src = PROFILE.photo;
    }
    const sample = `${card.first}${card.last}${card.role}`;
    Promise.all([
      document.fonts.load('800 200px "Sofia Sans Extra Condensed Variable"', sample),
      document.fonts.load('600 98px "Sofia Sans Condensed Variable"', sample),
    ])
      .then(paint)
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [built, card]);

  useFrame(() => {
    if (!built) return;
    const { parts, pivot } = built;
    const t = film.t;
    const T = film.time;
    const alive = film.reduced ? 0 : 1;

    const show = t < 6.5 || t > 14.4;
    swing.visible = show;
    if (!show) {
      for (const k of HW_ORDER) anchor(`hw.${k}`).on = 0;
      return;
    }

    // The badge returns for the ending; its assembly state is simply replayed from the start.
    const late = t > 10;
    const tt = late ? 0 : t;

    // Arriving from above, and the small swing that follows.
    const arrive = late ? ease(t, 14.5, 14.98) : film.intro;
    const drop = (1 - outCubic(arrive)) * 360;

    // Leaving for the document part of the page, and coming back beside the contact form:
    // only where the form leaves it room (up to 900px the form takes the whole width, see doc.css).
    const noRoom = film.w <= 900 || film.w < film.h * 0.9;
    const back = late && !noRoom ? outCubic(film.contact) : 0;
    const lift = late ? 620 * Math.min(smooth(film.outro), 1 - back) : 0;

    const hang = 1 - ease(tt, 1.0, 1.4);
    const hero = 1 - ease(tt, 1.2, 2.2);
    const swingA = alive * hang * (0.013 * Math.sin(T * 1.2) + 0.085 * (1 - arrive) * Math.sin(arrive * 11));
    const twist = alive * (hang * 0.075 * Math.sin(T * 0.55 + 1) + (1 - hang) * 0.028 * Math.sin(T * 0.5));
    const float = alive * (1 - hang) * 1.4 * Math.sin(T * 0.8);
    swing.rotation.z = swingA;

    const yaw = track(tt, YAW);
    const pitch = track(tt, PITCH);
    root.position.set(0, -HANG_Y + drop + lift + float, 0);
    root.rotation.set(pitch + alive * hero * film.py * 0.07, yaw + twist + alive * hero * film.px * 0.2, 0);

    // For the close-up the board becomes the centre of everything.
    const pv = ease(tt, 4.3, 4.96);
    pivot.position.set(-PCB_CENTRE.x * pv, -PCB_CENTRE.y * pv, -PCB_CENTRE.z * pv);

    // Coming apart: screws, back cover, then every layer.
    const screwsOut = ease(tt, 2.5, 2.94);
    const backOff = ease(tt, 2.8, 3.26);
    const ex = ease(tt, 3.1, 3.64);
    const gone = ease(tt, 4.3, 4.9);
    const far = inCubic(gone);

    parts.screws.position.z = -(18 * screwsOut + 14 * backOff + 86 * ex) - 460 * far;
    parts.back.position.z = -(14 * backOff + 76 * ex) - 460 * far;
    parts.battery.position.set(300 * far, 0, -26 * ex);
    parts.pcb.position.z = PCB_OUT * ex;
    parts.front.position.z = 420 * far;
    parts.button.position.set(-16 * ex, 0, 420 * far);
    parts.card.position.z = 30 * ex + 420 * far;
    const others = gone < 0.999;
    parts.screws.visible = parts.back.visible = parts.battery.visible = others;
    parts.front.visible = parts.button.visible = parts.card.visible = others;

    const off = ease(tt, 1.0, 1.42);
    parts.lanyard.position.y = 680 * inCubic(off);
    parts.lanyard.visible = off < 0.999;

    // Status lights.
    const blink = alive ? (Math.sin(T * 4.4) > -0.35 ? 1 : 0.1) : 1;
    built.recLights[0] && (built.recLights[0].emissiveIntensity = 0.95 * blink);
    built.recLights[1] && (built.recLights[1].emissiveIntensity = 1.3 * blink);
    // The halos sit on the left wall: show them only while that wall faces the camera.
    const total = yaw + twist + alive * hero * film.px * 0.2;
    const wallFacing = clamp((Math.sin(total) + 0.04) / 0.22) * (1 - gone);
    (built.recGlow.material as THREE.SpriteMaterial).opacity = 0.85 * blink * wallFacing;
    for (const g of built.levelGlows) (g.material as THREE.SpriteMaterial).opacity = 0.8 * wallFacing;

    // Signals on the board, in step with the pipeline caption.
    const p = span(t, BEAT.firmware[0], BEAT.firmware[1]);
    const closing = 1 - ease(t, 6.05, 6.3);
    const mic = ease(p, FW_STEPS[0] - 0.03, FW_STEPS[0] + 0.03) * closing;
    const work = ease(p, FW_STEPS[1] - 0.03, FW_STEPS[1] + 0.04) * closing;
    const save = ease(p, FW_STEPS[3] - 0.03, FW_STEPS[3] + 0.03) * closing;
    const send = ease(p, FW_STEPS[4] - 0.03, FW_STEPS[4] + 0.03) * closing;
    const flow = t * 1.6 + T * 0.24 * alive;

    for (const pu of built.pulses) {
      const w = pu.group === 'mic' ? mic : save;
      pu.sprite.visible = w > 0.01;
      if (!pu.sprite.visible) continue;
      const u = (((flow * (pu.group === 'mic' ? 1 : 1.3) + pu.phase) % 1) + 1) % 1;
      pu.trace.at(u, pu.sprite.position);
      (pu.sprite.material as THREE.SpriteMaterial).opacity = w * Math.min(1, u * 8, (1 - u) * 8);
    }
    built.chip.visible = work > 0.01;
    (built.chip.material as THREE.SpriteMaterial).opacity = work * (0.42 + 0.2 * Math.sin(flow * 9));
    built.rings.forEach((r, i) => {
      r.visible = send > 0.01;
      if (!r.visible) return;
      const u = (((flow * 0.9 + i / 3) % 1) + 1) % 1;
      r.scale.setScalar(5 + u * 52);
      (r.material as THREE.SpriteMaterial).opacity = send * (1 - u) * 0.85;
    });

    // Callouts.
    swing.updateMatrixWorld(true);
    HW_ORDER.forEach((k, i) => {
      const a = anchor(`hw.${k}`);
      a.on = ease(t, 3.6 + i * 0.028, 3.76 + i * 0.028) * (1 - ease(t, 4.2, 4.36));
      if (a.on <= 0) return;
      const [part, at] = HW_ANCHORS[k];
      parts[part].localToWorld(a.v.set(at[0], at[1], at[2]));
    });

    // Where the radio leaves the board, for the packets that fly to the warehouse.
    parts.pcb.localToWorld(anchor('antenna').v.set(...pcb(12, 0.9, 4.6)));
    void tmp;
  }, -2);

  return <primitive object={swing} />;
}
