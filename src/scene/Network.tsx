import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { film } from '../film/clock';
import { clamp, ease, seeded, smooth, span } from '../film/kf';
import { EdgeBoxes, Glows, lineMaterial, reveal, Segs, syncLineart } from './lineart';
import { accentColor, inkColor, PHONE, WAREHOUSE } from './shared';

/**
 * The chain as the software sees it: the warehouse in the middle and every store a line away.
 * Stock travels out along the lines; later, payments travel back.
 */
const STORES = 72;
const ARC_STEPS = 26;

/** Where the lines leave the warehouse: the middle of its roof (set coordinates). */
export const HUB: readonly [number, number, number] = [0, 1010, 0];
/** Where the online shop's window stands, relative to the warehouse. */
export const SHOP_AT = { x: 3720, z: 3070 };

interface Store {
  x: number;
  z: number;
  d: number;
  /** Extra height of the line's high point. */
  h: number;
  phase: number;
  speed: number;
  size: [number, number, number];
}

/** A point on the line from the hub to a store: u = 0 at the hub, 1 on the store's roof. */
export function arcPoint(s: { x: number; z: number; h: number; top: number }, u: number, out: THREE.Vector3) {
  const a = (1 - u) * (1 - u);
  const b = 2 * u * (1 - u);
  const c = u * u;
  return out.set(
    a * HUB[0] + b * s.x * 0.5 + c * s.x,
    a * HUB[1] + b * (HUB[1] + s.h) + c * s.top,
    a * HUB[2] + b * s.z * 0.5 + c * s.z,
  );
}

function layout(): Store[] {
  const rnd = seeded(7072);
  const out: Store[] = [];
  const phoneX = PHONE.x - WAREHOUSE.x;
  const phoneZ = PHONE.z - WAREHOUSE.z;
  let guard = 0;
  while (out.length < STORES && guard++ < 40000) {
    const ang = rnd() * Math.PI * 2;
    const d = 2300 + 5400 * Math.sqrt(rnd());
    const x = Math.sin(ang) * d * 1.08;
    const z = -Math.cos(ang) * d * 0.9 - 600;
    if (z > 3300) continue; // the cameras stand there
    if (Math.abs(x) < 1900 && Math.abs(z) < 1400) continue;
    if (x > 0 && Math.abs(z - 1240) < 420) continue; // the road the truck leaves by
    if (Math.hypot(x - SHOP_AT.x, z - SHOP_AT.z) < 1500) continue;
    if (Math.hypot(x - phoneX, z - phoneZ) < 1900) continue;
    if (out.some((o) => Math.hypot(o.x - x, o.z - z) < 640)) continue;
    const dist = Math.hypot(x, z);
    out.push({
      x,
      z,
      d: dist,
      h: 380 + dist * 0.2,
      phase: rnd(),
      speed: 0.8 + rnd() * 0.5,
      size: [200 + rnd() * 90, 120 + rnd() * 70, 150 + rnd() * 60],
    });
  }
  return out.sort((a, b) => a.d - b.d);
}

export function Network() {
  const built = useMemo(() => {
    const g = new THREE.Group();
    g.position.copy(WAREHOUSE);
    const stores = layout();
    const far = stores[stores.length - 1].d;

    // A mark on the ground under every store.
    const rings = new Segs();
    for (const s of stores) rings.circleXZ(s.x, 3, s.z, 250, 22);
    const ringLines = rings.build(lineMaterial('dim', 1));

    // The lines themselves. Segments are stored step by step, not line by line,
    // so drawing the first share of them makes every line grow out of the hub at once.
    const arcs = new Segs();
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const top = stores.map((s) => ({ x: s.x, z: s.z, h: s.h, top: s.size[1] }));
    for (let j = 0; j < ARC_STEPS; j++) {
      for (const s of top) {
        arcPoint(s, j / ARC_STEPS, a);
        arcPoint(s, (j + 1) / ARC_STEPS, b);
        arcs.line(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
    const arcLines = arcs.build(lineMaterial('ink', 1, { opacity: 0.62 }));

    // Store buildings and the parcels on their way to them.
    const boxes = new EdgeBoxes(STORES * 2);
    for (let i = 0; i < STORES * 2; i++) {
      boxes.hide(i);
      boxes.color(i, inkColor, 0);
    }
    boxes.commit();

    const pay = new Glows(STORES + 1, accentColor);
    const ping = new Glows(STORES, accentColor, true);

    g.add(ringLines, arcLines, boxes.mesh, pay.points, ping.points);
    return { g, stores, top, far, ringLines, arcLines, boxes, pay, ping, v: new THREE.Vector3() };
  }, []);

  useFrame(() => {
    const t = film.t;
    const on = t > 8.7 && t < 12.9;
    built.g.visible = on;
    if (!on) return;
    syncLineart();

    const { stores, top, boxes, pay, ping, v } = built;
    const idle = film.reduced ? 0 : film.time;

    reveal(built.ringLines, ease(t, 8.8, 9.24));
    // The lines grow out of the hub, and are reeled back in when the film moves on to one customer.
    reveal(built.arcLines, ease(t, 8.98, 9.46) * (1 - ease(t, 11.44, 11.72)));

    const stock = ease(t, 9.34, 9.5) * (1 - ease(t, 10.56, 10.76));
    const paying = ease(t, 10.62, 10.82) * (1 - ease(t, 11.42, 11.62));
    const flow = t * 0.95 + idle * 0.045;
    const cash = t * 1.25 + idle * 0.07;

    for (let i = 0; i < stores.length; i++) {
      const s = stores[i];
      // Stores come up in a wave from the middle outwards.
      const at = 8.82 + 0.36 * ((s.d - 2300) / (built.far - 2300));
      const up = smooth(span(t, at, at + 0.14));
      if (up <= 0) boxes.hide(i);
      else boxes.set(i, s.x, (s.size[1] * up) / 2, s.z, s.size[0], s.size[1] * up, s.size[2]);

      // Stock going out.
      const j = STORES + i;
      if (stock <= 0.001) boxes.hide(j);
      else {
        const u = (flow * s.speed + s.phase) % 1;
        arcPoint(top[i], u, v);
        const k = 82 * stock * Math.min(1, u * 9, (1 - u) * 9);
        boxes.set(j, v.x, v.y, v.z, k, k * 0.72, k);
        boxes.color(j, inkColor, 0);
      }

      // Money coming back: a ping at the till, then a light along the line to the hub.
      if (paying <= 0.001) {
        pay.hide(i);
        ping.hide(i);
        boxes.color(i, inkColor, 0);
      } else {
        const w = (cash * s.speed * 0.8 + s.phase * 3.7) % 1;
        const u = 1 - w;
        arcPoint(top[i], u, v);
        pay.set(i, v.x, v.y, v.z, 210, paying * Math.min(1, w * 10, (1 - w) * 6));
        const born = clamp(1 - w / 0.2);
        ping.set(i, s.x, s.size[1] + 20, s.z, 240 + 620 * (1 - born), paying * born * 0.9);
        boxes.blend(i, inkColor, accentColor, born * paying, born * paying * 0.55);
      }
    }
    // The hub glows a little with every payment that lands.
    pay.set(STORES, HUB[0], HUB[1] + 40, HUB[2], 900, paying * (0.34 + 0.12 * Math.sin(cash * 21)));
    boxes.commit();
    pay.commit();
    ping.commit();
  }, -2);

  return <primitive object={built.g} />;
}
