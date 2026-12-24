import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import type { Content } from '../content';
import { film } from '../film/clock';
import { clamp, ease, smooth } from '../film/kf';
import { anchor } from './anchors';
import { lineArt, lineMaterial, reveal, Segs } from './lineart';
import { inkColor, PHONE } from './shared';

/**
 * One customer's phone with the loyalty Mini App open. The app is drawn in line like
 * everything else in this room; only the cashback card keeps its real colour.
 */
type Ui = Content['loyalty']['ui'];

const BODY_W = 760;
const BODY_H = 1540;
const BODY_D = 60;
const SCREEN_W = 684;
const SCREEN_H = 1464;
const CARD_W = 600;
const CARD_H = 378;
/** Centre of the card's place on the screen, measured from the screen's centre. */
const SLOT_Y = 303;

/** What the two notifications do to the balance. They match the words of the notification chips. */
const RECEIVED = 12000;
const USED = 30000;

const DISPLAY = '"Sofia Sans Extra Condensed Variable", "Arial Narrow", sans-serif';
const DATA = '"Sofia Sans Condensed Variable", "Arial Narrow", sans-serif';

const group3 = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}

/** The app screen: white on nothing, so the room shows through. */
function drawScreen(cv: HTMLCanvasElement, ui: Ui, balance: number, pressed: boolean) {
  const c = cv.getContext('2d');
  if (!c) return;
  c.clearRect(0, 0, SCREEN_W, SCREEN_H);
  c.strokeStyle = '#fff';
  c.fillStyle = '#fff';
  c.lineWidth = 3;
  c.textBaseline = 'alphabetic';

  // Speaker slot.
  roundRect(c, SCREEN_W / 2 - 70, 34, 140, 26, 13);
  c.stroke();

  c.font = `600 58px ${DATA}`;
  c.fillText(ui.card, 44, 170);

  // Where the card lives.
  c.save();
  c.setLineDash([14, 12]);
  c.globalAlpha = 0.55;
  const slotTop = SCREEN_H / 2 - SLOT_Y - CARD_H / 2;
  roundRect(c, (SCREEN_W - CARD_W) / 2, slotTop, CARD_W, CARD_H, 30);
  c.stroke();
  c.restore();

  c.globalAlpha = 0.78;
  c.font = `500 46px ${DATA}`;
  c.fillText(ui.balance, 44, 730);
  c.globalAlpha = 1;
  c.font = `800 196px ${DISPLAY}`;
  c.fillText(group3(balance), 40, 906);

  // The button.
  const by = 1000;
  roundRect(c, 42, by, SCREEN_W - 84, 124, 62);
  if (pressed) c.fill();
  else c.stroke();
  c.font = `600 52px ${DATA}`;
  c.textAlign = 'center';
  if (pressed) c.globalCompositeOperation = 'destination-out';
  c.fillText(ui.show, SCREEN_W / 2, by + 80, SCREEN_W - 150);
  c.globalCompositeOperation = 'source-over';
  c.textAlign = 'left';

  // Earlier operations, as placeholders.
  c.globalAlpha = 0.5;
  for (let i = 0; i < 3; i++) {
    const y = 1216 + i * 84;
    c.beginPath();
    c.arc(70, y, 22, 0, Math.PI * 2);
    c.stroke();
    c.fillRect(118, y - 14, 250 - i * 36, 5);
    c.fillRect(118, y + 10, 130, 5);
    c.fillRect(SCREEN_W - 44 - 110, y - 3, 110, 5);
  }
  c.globalAlpha = 1;
}

/** Front of the cashback card. */
function drawCardFront(cv: HTMLCanvasElement, ui: Ui) {
  const c = cv.getContext('2d');
  if (!c) return;
  const w = cv.width;
  const h = cv.height;
  c.clearRect(0, 0, w, h);
  c.save();
  roundRect(c, 0, 0, w, h, 46);
  c.clip();
  c.fillStyle = '#C2185B';
  c.fillRect(0, 0, w, h);
  // A woven texture, like the printed card.
  c.strokeStyle = 'rgba(255,255,255,0.075)';
  c.lineWidth = 26;
  for (let x = -h; x < w + h; x += 74) {
    c.beginPath();
    c.moveTo(x, h + 20);
    c.lineTo(x + h, -20);
    c.stroke();
  }
  c.fillStyle = '#fff';
  c.textBaseline = 'alphabetic';
  c.font = `600 50px ${DATA}`;
  c.fillText(ui.card, 54, 96, w - 108);
  c.font = `800 190px ${DISPLAY}`;
  c.fillText('DILMUSS', 50, h - 62);
  c.restore();
}

/** Back of the card: a code to show at the till. Drawn to look like one, built so that it cannot be scanned. */
function drawCardBack(cv: HTMLCanvasElement) {
  const c = cv.getContext('2d');
  if (!c) return;
  const w = cv.width;
  const h = cv.height;
  c.clearRect(0, 0, w, h);
  c.save();
  roundRect(c, 0, 0, w, h, 46);
  c.clip();
  c.fillStyle = '#F3F4F0';
  c.fillRect(0, 0, w, h);

  const n = 23;
  const size = h - 110;
  const cell = size / n;
  const ox = (w - size) / 2;
  const oy = (h - size) / 2;
  let s = 20261207;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const inEye = (x: number, y: number) => (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
  c.fillStyle = '#1B1D1E';
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (inEye(x, y) || rnd() > 0.48) continue;
      c.fillRect(ox + x * cell + 0.6, oy + y * cell + 0.6, cell - 1.2, cell - 1.2);
    }
  }
  // Round corner marks instead of the square ones a real code needs.
  const eye = (cx: number, cy: number) => {
    c.lineWidth = cell * 0.95;
    c.strokeStyle = '#1B1D1E';
    c.beginPath();
    c.arc(cx, cy, cell * 2.9, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.arc(cx, cy, cell * 1.35, 0, Math.PI * 2);
    c.fill();
  };
  eye(ox + cell * 3.5, oy + cell * 3.5);
  eye(ox + size - cell * 3.5, oy + cell * 3.5);
  eye(ox + cell * 3.5, oy + size - cell * 3.5);
  // A magenta edge ties it to the front.
  c.fillStyle = '#C2185B';
  c.fillRect(0, 0, 26, h);
  c.restore();
}

function texture(cv: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function Phone({ ui }: { ui: Ui }) {
  const uiRef = useRef(ui);
  uiRef.current = ui;
  const drawn = useRef('');

  const built = useMemo(() => {
    const g = new THREE.Group();
    g.position.set(PHONE.x, PHONE.y + 30 + BODY_H / 2, PHONE.z);
    g.rotation.set(-0.09, 0.1, 0);

    // Body.
    const outline = new THREE.Shape();
    const r = 96;
    const hw = BODY_W / 2;
    const hh = BODY_H / 2;
    outline.moveTo(-hw + r, -hh);
    outline.lineTo(hw - r, -hh);
    outline.absarc(hw - r, -hh + r, r, -Math.PI / 2, 0, false);
    outline.lineTo(hw, hh - r);
    outline.absarc(hw - r, hh - r, r, 0, Math.PI / 2, false);
    outline.lineTo(-hw + r, hh);
    outline.absarc(-hw + r, hh - r, r, Math.PI / 2, Math.PI, false);
    outline.lineTo(-hw, -hh + r);
    outline.absarc(-hw + r, -hh + r, r, Math.PI, Math.PI * 1.5, false);
    const geo = new THREE.ExtrudeGeometry(outline, { depth: BODY_D, bevelEnabled: false, curveSegments: 10 });
    geo.translate(0, 0, -BODY_D / 2);
    const body = lineArt(geo, 'ink', 30);
    const bodyLines = body.children[1] as LineSegments2;

    // Screen border and side keys.
    const extra = new Segs();
    const sw = SCREEN_W / 2;
    const sh = SCREEN_H / 2;
    extra.rectXY(-sw, -sh, sw, sh, BODY_D / 2 + 1);
    extra.line(hw + 6, 250, 0, hw + 6, 430, 0).line(hw + 6, 120, 0, hw + 6, 200, 0);
    const extraLines = extra.build(lineMaterial('dim', 1));

    // Screen.
    const screenCanvas = document.createElement('canvas');
    screenCanvas.width = SCREEN_W;
    screenCanvas.height = SCREEN_H;
    const screenTex = texture(screenCanvas);
    const screenMat = new THREE.MeshBasicMaterial({ map: screenTex, transparent: true, depthWrite: false, toneMapped: false });
    screenMat.color = inkColor;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN_W, SCREEN_H), screenMat);
    screen.position.z = BODY_D / 2 + 2;

    // The cashback card: a real object with two printed sides.
    const frontCanvas = document.createElement('canvas');
    const backCanvas = document.createElement('canvas');
    frontCanvas.width = backCanvas.width = 900;
    frontCanvas.height = backCanvas.height = 567;
    const frontTex = texture(frontCanvas);
    const backTex = texture(backCanvas);
    const side = (map: THREE.Texture) =>
      new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.5, toneMapped: false, fog: false });
    const front = new THREE.Mesh(new THREE.PlaneGeometry(CARD_W, CARD_H), side(frontTex));
    front.position.z = 1.5;
    const back = new THREE.Mesh(new THREE.PlaneGeometry(CARD_W, CARD_H), side(backTex));
    back.rotation.y = Math.PI;
    back.position.z = -1.5;
    const card = new THREE.Group();
    card.add(front, back);

    // Where it stands on the floor.
    const foot = new Segs().circleXZ(0, 0, 0, 470, 48).build(lineMaterial('dim', 1));
    foot.position.set(PHONE.x, PHONE.y + 3, PHONE.z);

    g.add(body, extraLines, screen, card);
    return { g, body, bodyLines, extraLines, screen, screenMat, screenCanvas, screenTex, card, frontCanvas, frontTex, backCanvas, backTex, foot };
  }, []);

  // Print the card when the language changes, and again when the fonts have arrived.
  useEffect(() => {
    let alive = true;
    const paint = () => {
      if (!alive) return;
      drawCardFront(built.frontCanvas, ui);
      drawCardBack(built.backCanvas);
      built.frontTex.needsUpdate = true;
      built.backTex.needsUpdate = true;
      drawn.current = '';
    };
    paint();
    const sample = `${ui.card}${ui.balance}${ui.show}0123456789DILMUSS`;
    Promise.all([
      document.fonts.load(`800 190px "Sofia Sans Extra Condensed Variable"`, sample),
      document.fonts.load(`600 52px "Sofia Sans Condensed Variable"`, sample),
    ])
      .then(paint)
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [built, ui]);

  useFrame(() => {
    const t = film.t;
    const on = t > 11.3 && t < 12.9;
    built.g.visible = on;
    built.foot.visible = on;
    const chip0 = anchor('chip.0');
    const chip1 = anchor('chip.1');
    if (!on) {
      chip0.on = 0;
      chip1.on = 0;
      return;
    }

    const draw = ease(t, 11.4, 11.72) * (1 - ease(t, 12.6, 12.78));
    reveal(built.bodyLines, draw);
    reveal(built.extraLines, clamp(draw * 2 - 1));
    reveal(built.foot, draw);
    built.body.children[0].visible = draw > 0.05;
    built.screenMat.opacity = clamp(draw * 2.4 - 1.3);
    built.screen.visible = built.screenMat.opacity > 0.01;

    // The balance follows the notifications.
    const u = uiRef.current;
    const final = Number(u.amount.replace(/\D/g, '')) || 48500;
    const start = final + USED - RECEIVED;
    const raw = start + RECEIVED * ease(t, 11.92, 12.02) - USED * ease(t, 12.3, 12.42);
    const balance = Math.round(raw / 500) * 500;
    const pressed = t > 12.05 && t < 12.2;
    const key = `${balance}|${pressed}|${u.card}|${u.balance}|${u.show}`;
    if (key !== drawn.current) {
      drawn.current = key;
      drawScreen(built.screenCanvas, u, balance, pressed);
      built.screenTex.needsUpdate = true;
    }

    // The card rises off the screen and turns over to show its code.
    const appear = ease(t, 11.62, 11.8) * (1 - ease(t, 12.6, 12.72));
    const lift = ease(t, 12.08, 12.2);
    const flip = smooth(ease(t, 12.12, 12.3));
    const card = built.card;
    card.visible = appear > 0.01;
    card.position.set(0, SLOT_Y - 10 * lift, BODY_D / 2 + 6 + 330 * lift);
    card.rotation.set(-0.1 * lift, Math.PI * flip, 0);
    card.scale.setScalar((0.9 + 0.1 * appear) * (1 + 0.16 * lift));
    for (const m of card.children) ((m as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = appear;

    // Notifications.
    const leave = 1 - ease(t, 12.5, 12.58);
    chip0.on = ease(t, 11.86, 11.94) * leave;
    chip1.on = ease(t, 12.26, 12.34) * leave;
    built.g.updateMatrixWorld(true);
    built.g.localToWorld(chip0.v.set(BODY_W / 2 - 60, 520, 60));
    built.g.localToWorld(chip1.v.set(BODY_W / 2 - 60, 20, 60));
  }, -2);

  return (
    <>
      <primitive object={built.g} />
      <primitive object={built.foot} />
    </>
  );
}
