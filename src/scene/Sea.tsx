import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import type { UsvTag } from '../content';
import { film } from '../film/clock';
import { clamp, ease } from '../film/kf';
import { anchor } from './anchors';
import { seaTime, waveHeight } from './Ground';
import { lineArt, lineMaterial, rewrite, Segs } from './lineart';
import { accentColor, SEA } from './shared';
import { BUOYS, COURSE, routeAt, usvProgress } from './usvPath';

/**
 * The unmanned surface vehicle on its test course: it scans the water, recognises
 * the buoys and steers between them. Coordinates are relative to the middle of the sea.
 */
const WAKE = 34;
const ROUTE_STEPS = 150;
const SCAN_RANGE = 1100;
const SEE_RANGE = 1750;

/** Where each callout touches the boat (boat coordinates: bow towards +X). */
const TAGS: Record<UsvTag, [number, number, number]> = {
  lidar: [-40, 724, 0],
  camera: [392, 330, 30],
  lora: [-330, 742, -160],
  fc: [200, 246, 110],
  jetson: [-220, 286, 140],
};
const LIDAR_Y = 684;
const TAG_ORDER: UsvTag[] = ['lidar', 'camera', 'lora', 'jetson', 'fc'];

function hull() {
  const s = new THREE.Shape();
  s.moveTo(-560, -72);
  s.lineTo(280, -72);
  s.lineTo(590, 0);
  s.lineTo(280, 72);
  s.lineTo(-560, 72);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 150, bevelEnabled: false });
  // Shape plane (x, y) becomes the water plane (x, z); the extrusion becomes height.
  g.rotateX(-Math.PI / 2);
  g.translate(0, -52, 0);
  return g;
}

function buildBoat() {
  const boat = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, x: number, y: number, z: number, tone: 'ink' | 'accent' = 'ink', angle = 24) => {
    // A heavier pen than the water's: the boat has to stand clear of the waves.
    const part = lineArt(geo, tone, angle, tone === 'accent' ? 1.9 : 1.7);
    part.position.set(x, y, z);
    boat.add(part);
    return part;
  };

  add(hull(), 0, 0, -330);
  add(hull(), 0, 0, 330);
  // The deck is narrower than the hulls are apart, so both pontoons show beside it.
  add(new THREE.BoxGeometry(760, 24, 590), -60, 124, 0);
  add(new THREE.BoxGeometry(250, 150, 280), -150, 211, 0); // computer
  add(new THREE.BoxGeometry(210, 110, 230), 150, 191, 0); // flight controller
  add(new THREE.BoxGeometry(26, 520, 26), -40, 385, 0); // mast
  add(new THREE.CylinderGeometry(62, 62, 78, 12), -40, LIDAR_Y, 0, 'accent', 20); // LiDAR
  add(new THREE.BoxGeometry(96, 84, 110), 340, 300, 0); // camera
  add(new THREE.BoxGeometry(22, 180, 22), 340, 215, 0);
  const lens = add(new THREE.CylinderGeometry(30, 30, 30, 8), 398, 304, 0, 'ink', 30);
  lens.rotation.z = Math.PI / 2;
  // Thrusters.
  for (const z of [-330, 330]) {
    const th = add(new THREE.CylinderGeometry(48, 48, 150, 10), -560, -70, z, 'ink', 30);
    th.rotation.z = Math.PI / 2;
  }

  // Radio antenna and the camera's field of view, as plain lines.
  const thin = new Segs();
  thin.line(-330, 136, -160, -330, 740, -160);
  thin.line(-345, 740, -160, -315, 740, -160);
  boat.add(thin.build(lineMaterial('ink', 1.7)));

  const view = new Segs();
  const fx = 398 + 620;
  const corners: [number, number, number][] = [
    [fx, 304 + 150, -270],
    [fx, 304 + 150, 270],
    [fx, 304 - 150, 270],
    [fx, 304 - 150, -270],
  ];
  for (const c of corners) view.line(398, 304, 0, ...c);
  view.path(corners, true);
  const viewLines = view.build(lineMaterial('accent', 1.1, { opacity: 0.5 }));
  boat.add(viewLines);
  return { boat, viewLines };
}

function buildBuoy() {
  const g = new THREE.Group();
  const base = lineArt(new THREE.CylinderGeometry(92, 106, 120, 10), 'ink', 30, 1.6);
  base.position.y = 30;
  const top = lineArt(new THREE.ConeGeometry(70, 250, 10), 'ink', 24, 1.6);
  top.position.y = 215;
  g.add(base, top);
  // Detection frame.
  const frame = new Segs().box(-150, -60, -150, 150, 380, 150).build(lineMaterial('accent', 1.5));
  frame.visible = false;
  g.add(frame);
  return { g, frame };
}

export function Sea() {
  const built = useMemo(() => {
    const g = new THREE.Group();
    g.position.copy(SEA);

    const { boat, viewLines } = buildBoat();
    boat.rotation.order = 'YZX';
    g.add(boat);

    const buoys = BUOYS.map(([x, z]) => {
      const b = buildBuoy();
      b.g.position.set(x, 0, z);
      g.add(b.g);
      return { ...b, x, z, seen: 0 };
    });

    // The planned course: dashed, drawn a little ahead of the boat.
    const route = new Segs();
    const p = { x: 0, z: 0 };
    const q = { x: 0, z: 0 };
    for (let i = 0; i < ROUTE_STEPS; i++) {
      routeAt(i / ROUTE_STEPS, p);
      routeAt((i + 1) / ROUTE_STEPS, q);
      route.line(p.x, 46, p.z, q.x, 46, q.z);
    }
    const routeLines = route.build(lineMaterial('accent', 1.6, { dashed: true, dashSize: 70, gapSize: 54 }));
    const routeData = new Float32Array(ROUTE_STEPS * 6);

    // Wake behind both hulls.
    const wakeData = new Float32Array(WAKE * 2 * 6);
    const wakeSegs = new Segs();
    for (let i = 0; i < WAKE * 2; i++) wakeSegs.line(0, 0, 0, 0, 0, 0);
    const wake = wakeSegs.build(lineMaterial('ink', 1.2, { opacity: 0.7 }));

    // LiDAR: range ring, sweeping sector and its leading edge.
    const scan = new THREE.Group();
    const ring = new Segs().circleXZ(0, 0, 0, SCAN_RANGE, 72).build(lineMaterial('accent', 1, { opacity: 0.45 }));
    const sectorMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
      fog: false,
      blending: THREE.AdditiveBlending,
    });
    sectorMat.color = accentColor;
    const sector = new THREE.Mesh(new THREE.CircleGeometry(SCAN_RANGE, 24, 0, 0.62), sectorMat);
    sector.rotation.x = -Math.PI / 2;
    const beam = new Segs().line(0, 0, 0, SCAN_RANGE, 0, 0).build(lineMaterial('accent', 1.4));
    const sweep = new THREE.Group();
    sweep.add(sector, beam);
    scan.add(ring, sweep);

    g.add(routeLines, wake, scan);
    return { g, boat, viewLines, buoys, routeLines, routeData, wake, wakeData, scan, sweep, ring, sectorMat, a: { x: 0, z: 0 }, b: { x: 0, z: 0 } };
  }, []);

  useFrame(() => {
    const t = film.t;
    const on = t > 12.3 && t < 14.5;
    built.g.visible = on;
    for (const k of TAG_ORDER) if (!on) anchor(`usv.${k}`).on = 0;
    if (!on) return;

    const { boat, a, b } = built;
    const tau = seaTime();
    const u = usvProgress(t);
    const h = (x: number, z: number) => waveHeight(SEA.x + x, SEA.z + z, tau);

    // Position, heading, and the lean the waves give it.
    routeAt(u, a);
    routeAt(u + 0.004, b);
    const heading = Math.atan2(-(b.z - a.z), b.x - a.x);
    const cos = Math.cos(heading);
    const sin = Math.sin(heading);
    const fx = cos;
    const fz = -sin;
    const sx = sin;
    const sz = cos;
    const bow = h(a.x + fx * 480, a.z + fz * 480);
    const stern = h(a.x - fx * 480, a.z - fz * 480);
    const port = h(a.x + sx * 330, a.z + sz * 330);
    const star = h(a.x - sx * 330, a.z - sz * 330);
    boat.position.set(a.x, (bow + stern + port + star) / 4 + 14, a.z);
    boat.rotation.set(-Math.atan2(port - star, 660) * 0.8, heading, Math.atan2(bow - stern, 960) * 0.8);

    const arrive = ease(t, 12.5, 12.82);
    const leave = 1 - ease(t, 14.26, 14.38);
    const shown = arrive * leave;
    boat.scale.setScalar(0.001 + 0.999 * ease(t, 12.42, 12.7));

    // Course: the stretch ahead of the bow, lying on the waves. Segments outside it are
    // folded onto its ends, so the dashes stay where they are on the water.
    const first = Math.ceil((u + 640 / COURSE) * ROUTE_STEPS);
    const last = Math.max(first, Math.min(ROUTE_STEPS, Math.floor((u + (640 + 2000 * shown) / COURSE) * ROUTE_STEPS)));
    const rd = built.routeData;
    for (let i = 0, k = 0; i < ROUTE_STEPS; i++) {
      for (const j of [i, i + 1]) {
        routeAt(Math.min(last, Math.max(first, j)) / ROUTE_STEPS, b);
        rd[k++] = b.x;
        rd[k++] = h(b.x, b.z) + 16;
        rd[k++] = b.z;
      }
    }
    rewrite(built.routeLines, rd);
    built.routeLines.visible = shown > 0.01;
    built.routeLines.material.opacity = 0.9 * shown;

    // Wake: where each hull was a moment ago.
    const data = built.wakeData;
    let o = 0;
    for (const side of [-1, 1]) {
      let px = 0;
      let py = 0;
      let pz = 0;
      for (let i = 0; i <= WAKE; i++) {
        const back = u - (i / WAKE) * 0.062;
        routeAt(back, b);
        const spread = side * (330 + i * 7);
        // Perpendicular to the heading at the boat is close enough along this gentle course.
        const x = b.x + sx * spread - fx * 520;
        const z = b.z + sz * spread - fz * 520;
        const y = h(x, z) + 10;
        if (i > 0) {
          data[o++] = px;
          data[o++] = py;
          data[o++] = pz;
          data[o++] = x;
          data[o++] = y;
          data[o++] = z;
        }
        px = x;
        py = y;
        pz = z;
      }
    }
    rewrite(built.wake, data);
    built.wake.material.opacity = 0.62 * shown;

    // LiDAR sweep, level with the sensor.
    built.scan.position.set(a.x, boat.position.y + LIDAR_Y, a.z);
    built.scan.visible = shown > 0.01;
    const spin = t * 9 + (film.reduced ? 0 : film.time * 1.1);
    built.sweep.rotation.y = spin;
    built.ring.material.opacity = 0.42 * shown;
    built.sectorMat.opacity = 0.2 * shown;
    built.viewLines.material.opacity = 0.5 * shown;

    // Buoys ride the waves, and get a frame once the boat has recognised them.
    for (const bu of built.buoys) {
      bu.g.position.y = h(bu.x, bu.z) - 6;
      bu.g.rotation.z = (h(bu.x + 90, bu.z) - h(bu.x - 90, bu.z)) / 220;
      const dx = bu.x - a.x;
      const dz = bu.z - a.z;
      const ahead = dx * fx + dz * fz;
      const dist = Math.hypot(dx, dz);
      const seen = clamp((SEE_RANGE - dist) / 260) * clamp((ahead + 500) / 260) * shown;
      bu.frame.visible = seen > 0.02;
      const s = 1.5 - 0.5 * seen;
      bu.frame.scale.set(s, 1, s);
    }

    // Callouts, in the close shot only.
    boat.updateMatrixWorld(true);
    TAG_ORDER.forEach((k, i) => {
      const tag = anchor(`usv.${k}`);
      tag.on = ease(t, 12.92 + i * 0.028, 13.04 + i * 0.028) * (1 - ease(t, 13.44, 13.54));
      if (tag.on <= 0) return;
      const at = TAGS[k];
      boat.localToWorld(tag.v.set(at[0], at[1], at[2]));
    });
  }, -2);

  return <primitive object={built.g} />;
}
