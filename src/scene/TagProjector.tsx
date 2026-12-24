import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { captions as shown, TOP_BAR } from '../film/captions';
import { clamp, smooth } from '../film/kf';
import { stacked } from '../film/layout';
import { eachTag } from './anchors';

/** One callout or chip, and where it stands this frame. */
interface Slot {
  el: HTMLElement;
  /** The words of a callout; a chip has none and is its own box. */
  label: HTMLElement | null;
  east: boolean;
  north: boolean;
  order: number;
  on: boolean;
  key: string;
  text: string;
  w: number;
  h: number;
  ax: number;
  ay: number;
  amount: number;
  left: number;
  bottom: number;
}

/** Labels keep this far from the edge of the screen, */
const EDGE = 8;
/** this far from each other, */
const GAP = 4;
/** and this far from the caption. */
const CLEAR = 8;

/**
 * Moves the HTML callouts to where their 3D anchors are on screen and keeps their labels readable:
 * inside the screen, off the caption and never on top of one another. Runs after the camera and the sets.
 */
export function TagProjector() {
  const v = useMemo(() => new THREE.Vector3(), []);
  const slots = useMemo(() => new WeakMap<HTMLElement, Slot>(), []);
  const mem = useMemo(() => ({ n: 0, frame: 0, w: 0, h: 0, tags: [] as Slot[], chips: [] as Slot[] }), []);

  useFrame(({ camera, size }) => {
    const W = size.width;
    const H = size.height;
    const { tags, chips } = mem;
    const captions = shown.rects;
    // The same test as the stylesheet's small-screen layout.
    const lead = stacked() || H < 520 ? 18 : 30;
    const remeasure = W !== mem.w || H !== mem.h || mem.frame++ % 90 === 0;
    mem.w = W;
    mem.h = H;
    tags.length = 0;
    chips.length = 0;

    eachTag((el, a) => {
      let s = slots.get(el);
      if (!s) {
        const c = el.classList;
        s = {
          el,
          label: el.querySelector<HTMLElement>('.tag__label'),
          east: c.contains('tag--ne') || c.contains('tag--se'),
          north: c.contains('tag--ne') || c.contains('tag--nw'),
          order: mem.n++,
          on: false,
          key: '',
          text: '',
          w: 0,
          h: 0,
          ax: 0,
          ay: 0,
          amount: 0,
          left: 0,
          bottom: 0,
        };
        slots.set(el, s);
      }
      v.copy(a.v).project(camera);
      const on = a.on > 0.004 && v.z > -1 && v.z < 1;
      if (on !== s.on) {
        s.on = on;
        s.key = '';
        el.classList.toggle('is-on', on);
      }
      if (!on) return;
      s.ax = (v.x * 0.5 + 0.5) * W;
      s.ay = (-v.y * 0.5 + 0.5) * H;
      s.amount = a.on;
      (s.label ? tags : chips).push(s);
    });

    if (!tags.length && !chips.length) return;

    // Read every size first and write every position after, so the page is laid out once at most.
    for (const list of [tags, chips]) {
      for (const s of list) {
        const box = s.label ?? s.el;
        const text = box.textContent ?? '';
        if (remeasure || s.w === 0 || text !== s.text) {
          s.text = text;
          s.w = box.offsetWidth;
          s.h = box.offsetHeight;
        }
      }
    }

    // A label that would lie on the caption goes to the other side of its anchor, clear of the text.
    const offCaption = (s: Slot) => {
      for (let k = 0; k < captions.length; k += 4) {
        const top = captions[k + 1] - CLEAR;
        const bottom = captions[k + 3] + CLEAR;
        if (s.left > captions[k + 2] + CLEAR || s.left + s.w < captions[k] - CLEAR) continue;
        if (s.bottom - s.h > bottom || s.bottom < top) continue;
        s.bottom = s.ay > (top + bottom) / 2 ? Math.max(bottom + s.h, s.ay + lead) : Math.min(top, s.ay - lead);
      }
    };

    // Each label starts a short diagonal away from its anchor, pulled back inside the screen.
    for (const s of tags) {
      s.left = clamp(s.east ? s.ax + lead : s.ax - lead - s.w, EDGE, Math.max(EDGE, W - EDGE - s.w));
      s.bottom = s.north ? s.ay - lead : s.ay + lead;
      offCaption(s);
    }

    // Labels that would cover each other move apart, the upper one up and the lower one down.
    tags.sort((p, q) => p.bottom - q.bottom || p.order - q.order);
    for (let pass = 0; pass < 8; pass++) {
      let moved = false;
      for (let i = 0; i < tags.length; i++) {
        for (let j = i + 1; j < tags.length; j++) {
          const p = tags[i];
          const q = tags[j];
          if (p.left > q.left + q.w + GAP || q.left > p.left + p.w + GAP) continue;
          const hi = p.bottom <= q.bottom ? p : q;
          const lo = hi === p ? q : p;
          // A label that is still arriving pushes its neighbours only as far as it has arrived.
          const need = (lo.h + GAP - (lo.bottom - hi.bottom)) * smooth(clamp(Math.min(p.amount, q.amount) * 1.6));
          if (need < 0.05) continue;
          hi.bottom -= need / 2;
          lo.bottom += need / 2;
          moved = true;
        }
      }
      if (!moved) break;
    }

    for (const s of tags) {
      offCaption(s);
      s.bottom = clamp(s.bottom, TOP_BAR + s.h, H - EDGE);
      // The lead runs from the anchor to the nearest point of the label's underline.
      const px = clamp(s.east ? s.ax + lead : s.ax - lead, s.left + 4, s.left + s.w - 4);
      const dx = px - s.ax;
      const dy = s.bottom - s.ay;
      const len = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx) * 57.29578;
      const lx = Math.round(s.left - s.ax);
      const ly = Math.round(s.bottom - s.h - s.ay);
      const key = `${s.ax.toFixed(1)}|${s.ay.toFixed(1)}|${s.amount.toFixed(3)}|${lx}|${ly}|${len.toFixed(1)}|${ang.toFixed(1)}`;
      if (key === s.key) continue;
      s.key = key;
      const css = s.el.style;
      css.transform = `translate3d(${s.ax.toFixed(1)}px, ${s.ay.toFixed(1)}px, 0)`;
      css.setProperty('--on', s.amount.toFixed(3));
      css.setProperty('--lx', String(lx));
      css.setProperty('--ly', String(ly));
      css.setProperty('--len', len.toFixed(1));
      css.setProperty('--ang', ang.toFixed(1));
    }

    // Chips stand beside their anchor, or as close to it as the screen allows.
    for (const s of chips) {
      const x = clamp(s.ax, EDGE, Math.max(EDGE, W - EDGE - s.w));
      const key = `${x.toFixed(1)}|${s.ay.toFixed(1)}|${s.amount.toFixed(3)}`;
      if (key === s.key) continue;
      s.key = key;
      s.el.style.transform = `translate3d(${x.toFixed(1)}px, ${s.ay.toFixed(1)}px, 0)`;
      s.el.style.setProperty('--on', s.amount.toFixed(3));
    }
  }, -1);

  return null;
}
