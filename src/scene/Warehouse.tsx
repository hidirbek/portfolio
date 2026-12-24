import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { film } from '../film/clock';
import { clamp, ease, inCubic, seeded, smooth, span } from '../film/kf';
import { anchor } from './anchors';
import { EdgeBoxes, lineArt, lineMaterial, Segs, syncLineart } from './lineart';
import { accentColor, glowSprite, inkColor, WAREHOUSE } from './shared';
import { Trace } from './trace';

/**
 * The warehouse the WMS runs: two floors of racks, a scan gate between receiving and
 * the aisles, and a truck at dispatch. Boxes come in, get scanned, are put away,
 * and later picked and loaded. Everything is drawn in the set's own coordinates
 * (origin on the floor at the centre of the building).
 */
const FLOORS = 2;
const ROWS = [-560, -280, 0, 280, 560];
const BAYS = 6;
const LEVELS = 3;
const X0 = -420;
const BAY = 250;
const FLOOR_H = 470;
const CELL_H = 115;
const BOX: [number, number, number] = [188, 84, 74];
const GATE_X = -760;
const LANE_Z = 380;
const TRUCK_X = 260;
const TRUCK_Z = 1240;

const cellIndex = (f: number, r: number, b: number, l: number) => ((f * ROWS.length + r) * BAYS + b) * LEVELS + l;
const CELLS = FLOORS * ROWS.length * BAYS * LEVELS;

interface Mover {
  cell: number;
  trace: Trace;
  from: number;
  to: number;
  gate: number;
}

export function Warehouse() {
  const built = useMemo(() => {
    const g = new THREE.Group();
    g.position.copy(WAREHOUSE);

    const ink = new Segs();
    const dim = new Segs();
    const acc = new Segs();

    // Building: floor outline, a faint roof.
    ink.rectXZ(-1300, -800, 1300, 800, 2);
    dim.rectXZ(-1300, -800, 1300, 800, 1010);
    for (const [x, z] of [
      [-1300, -800],
      [1300, -800],
      [1300, 800],
      [-1300, 800],
    ]) {
      dim.line(x, 0, z, x, 1010, z);
    }

    // Upper floor: a deck on columns.
    ink.rectXZ(-500, -690, 1150, 700, FLOOR_H);
    for (const x of [-500, 325, 1150]) {
      for (const z of [-690, 700]) dim.line(x, 0, z, x, FLOOR_H, z);
    }

    // Racks: uprights at every bay, a beam at every level, front and back.
    const x1 = X0 + BAYS * BAY;
    for (let f = 0; f < FLOORS; f++) {
      const y0 = f * FLOOR_H + 14;
      for (const z of ROWS) {
        for (const dz of [-50, 50]) {
          for (let b = 0; b <= BAYS; b++) ink.line(X0 + b * BAY, y0 - 14, z + dz, X0 + b * BAY, y0 + LEVELS * CELL_H, z + dz);
          for (let l = 0; l <= LEVELS; l++) ink.line(X0, y0 + l * CELL_H, z + dz, x1, y0 + l * CELL_H, z + dz);
        }
        for (const x of [X0, x1]) {
          for (let l = 0; l <= LEVELS; l++) ink.line(x, y0 + l * CELL_H, z - 50, x, y0 + l * CELL_H, z + 50);
        }
      }
    }

    // Receiving dock and the roller lane through the gate.
    ink.rectXZ(-1250, 300, -1020, 700, 6);
    for (const dz of [-58, 58]) ink.line(-1010, 26, LANE_Z + dz, -540, 26, LANE_Z + dz);
    for (let x = -1000; x <= -550; x += 45) dim.line(x, 26, LANE_Z - 58, x, 26, LANE_Z + 58);

    // The scan gate.
    acc.path([
      [GATE_X, 0, LANE_Z - 120],
      [GATE_X, 250, LANE_Z - 120],
      [GATE_X, 250, LANE_Z + 120],
      [GATE_X, 0, LANE_Z + 120],
    ]);
    acc.line(GATE_X - 26, 250, LANE_Z - 120, GATE_X + 26, 250, LANE_Z - 120);
    acc.line(GATE_X - 26, 250, LANE_Z + 120, GATE_X + 26, 250, LANE_Z + 120);

    // Dispatch: a door in the front wall and the bay in front of it.
    ink.path([
      [TRUCK_X - 120, 0, 800],
      [TRUCK_X - 120, 260, 800],
      [TRUCK_X + 120, 260, 800],
      [TRUCK_X + 120, 0, 800],
    ]);
    dim.rectXZ(TRUCK_X - 150, 690, TRUCK_X + 150, 790, 6);

    g.add(ink.build(lineMaterial('ink', 1.15)), dim.build(lineMaterial('dim', 1)), acc.build(lineMaterial('accent', 1.7)));

    // The light curtain inside the gate.
    const curtainMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
      fog: false,
      blending: THREE.AdditiveBlending,
    });
    curtainMat.color = accentColor;
    const curtain = new THREE.Mesh(new THREE.PlaneGeometry(240, 250), curtainMat);
    curtain.rotation.y = Math.PI / 2;
    curtain.position.set(GATE_X, 125, LANE_Z);
    const flash = glowSprite(0xffffff, 520);
    (flash.material as THREE.SpriteMaterial).color = accentColor;
    flash.position.set(GATE_X, 150, LANE_Z);
    g.add(curtain, flash);

    // Truck at dispatch: cargo box, cab, wheels.
    const truck = new THREE.Group();
    const cargo = lineArt(new THREE.BoxGeometry(620, 300, 270));
    cargo.position.set(0, 240, 0);
    const cab = lineArt(new THREE.BoxGeometry(190, 230, 250));
    cab.position.set(420, 205, 0);
    truck.add(cargo, cab);
    for (const wx of [-200, 60, 420]) {
      for (const wz of [-138, 138]) {
        const wheel = lineArt(new THREE.CylinderGeometry(52, 52, 30, 20), 'ink', 40);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(wx, 52, wz);
        truck.add(wheel);
      }
    }
    // It stands along the front wall, nose towards the stores.
    truck.position.set(TRUCK_X, 0, TRUCK_Z);
    g.add(truck);

    // Boxes: one instance per rack cell.
    const boxes = new EdgeBoxes(CELLS);
    g.add(boxes.mesh);
    const rnd = seeded(20261207);
    const home: THREE.Vector3[] = [];
    const size: [number, number, number][] = [];
    const kind: ('empty' | 'static' | 'in' | 'out')[] = [];
    const order: number[] = [];
    for (let f = 0; f < FLOORS; f++) {
      for (let r = 0; r < ROWS.length; r++) {
        for (let b = 0; b < BAYS; b++) {
          for (let l = 0; l < LEVELS; l++) {
            const s: [number, number, number] = [BOX[0] - rnd() * 46, BOX[1] - rnd() * 22, BOX[2] - rnd() * 8];
            size.push(s);
            home.push(
              new THREE.Vector3(X0 + (b + 0.5) * BAY + (rnd() - 0.5) * 22, f * FLOOR_H + 14 + l * CELL_H + s[1] / 2 + 3, ROWS[r]),
            );
            kind.push(rnd() < 0.6 ? 'static' : 'empty');
            // The order in which the "3D map" lights the cells: bay by bay, floor after floor.
            order.push((f * BAYS + b + l * 0.22 + r * 0.08) / (FLOORS * BAYS));
          }
        }
      }
    }

    // Pick which cells receive a box and which give one up; prefer the rows nearest the camera.
    const pick = (want: 'empty' | 'static', rows: number[], n: number) => {
      const out: number[] = [];
      let guard = 0;
      while (out.length < n && guard++ < 4000) {
        const f = Math.floor(rnd() * FLOORS);
        const r = rows[Math.floor(rnd() * rows.length)];
        const c = cellIndex(f, r, Math.floor(rnd() * BAYS), Math.floor(rnd() * LEVELS));
        if (kind[c] === want && !out.includes(c)) out.push(c);
      }
      return out;
    };
    const cellParts = (c: number) => {
      const l = c % LEVELS;
      const b = Math.floor(c / LEVELS) % BAYS;
      const r = Math.floor(c / (LEVELS * BAYS)) % ROWS.length;
      const f = Math.floor(c / (LEVELS * BAYS * ROWS.length));
      return { f, r, b, l };
    };

    const inbound: Mover[] = pick('empty', [3, 4, 4, 2], 14)
      .sort((a, b) => cellParts(a).f - cellParts(b).f)
      .map((c, i) => {
        kind[c] = 'in';
        const { f, r } = cellParts(c);
        const h = home[c];
        const aisle = ROWS[r] + 140;
        const yF = f * FLOOR_H + 62;
        const slot: [number, number, number] = [-1200 + (i % 3) * 78, 48 + Math.floor(i / 6) * 90, 460 + (Math.floor(i / 3) % 2) * 104];
        const trace = new Trace([
          slot,
          [-1010, 70, LANE_Z],
          [-560, 70, LANE_Z],
          [-520, yF, aisle],
          [h.x, yF, aisle],
          [h.x, h.y, aisle],
          [h.x, h.y, h.z],
        ]);
        const from = 6.92 + i * 0.118;
        // Share of the walk at which the box is under the gate.
        const gate = (trace.len[1] + (GATE_X + 1010)) / trace.total;
        return { cell: c, trace, from, to: from + 0.62, gate };
      });

    const outbound: Mover[] = pick('static', [2, 3, 4], 10).map((c, i) => {
      kind[c] = 'out';
      const { f, r } = cellParts(c);
      const h = home[c];
      const aisle = ROWS[r] + 140;
      const yF = f * FLOOR_H + 62;
      const trace = new Trace([
        [h.x, h.y, h.z],
        [h.x, h.y, aisle],
        [h.x, yF, aisle],
        [1170, 70, aisle],
        [1170, 70, 735],
        [TRUCK_X, 70, 735],
        [TRUCK_X, 70, 820],
        [TRUCK_X, 230, TRUCK_Z],
      ]);
      const from = 7.96 + i * 0.085;
      return { cell: c, trace, from, to: from + 0.55, gate: 0 };
    });

    for (let c = 0; c < CELLS; c++) {
      if (kind[c] === 'empty') boxes.hide(c);
      else boxes.set(c, home[c].x, home[c].y, home[c].z, ...size[c]);
      boxes.color(c, inkColor, 0);
    }
    boxes.commit();

    return { g, boxes, home, size, kind, order, inbound, outbound, curtainMat, flash, truck, v: new THREE.Vector3() };
  }, []);

  useFrame(() => {
    const t = film.t;
    const on = t > 5.9 && t < 11.6;
    built.g.visible = on;
    const tags: [string, number, number, number, number, number][] = [
      // id, x, y, z, from, to
      ['wms.receiving', -1130, 200, 560, 7.22, 7.86],
      ['wms.racks', X0, FLOOR_H + 14 + LEVELS * CELL_H, 610, 7.3, 7.86],
      ['wms.dispatch', TRUCK_X - 310, 30, TRUCK_Z + 135, 7.38, 7.86],
      ['wms.gate', GATE_X, 252, LANE_Z + 120, 8.16, 8.78],
    ];
    for (const [id, x, y, z, a, b] of tags) {
      const tag = anchor(id);
      tag.on = on ? ease(t, a, a + 0.14) * (1 - ease(t, b - 0.1, b)) : 0;
      if (tag.on > 0) tag.v.set(WAREHOUSE.x + x, WAREHOUSE.y + y, WAREHOUSE.z + z);
    }
    if (!on) return;
    syncLineart();

    const { boxes, v } = built;
    let flash = 0;

    // The map lights every cell once, bay by bay.
    const sweep = span(t, 8.04, 8.74) * 1.3 - 0.15;
    for (let c = 0; c < CELLS; c++) {
      if (built.kind[c] !== 'static') continue;
      const k = clamp(1 - Math.abs(sweep - built.order[c]) * 9);
      boxes.blend(c, inkColor, accentColor, k, k * 0.82);
    }

    // Arriving: off the dock, through the gate, into the cell.
    for (const m of built.inbound) {
      const u = span(t, m.from, m.to);
      const s = built.size[m.cell];
      m.trace.at(smooth(u), v);
      boxes.set(m.cell, v.x, v.y, v.z, s[0], s[1], s[2]);
      const scanned = Math.exp(-Math.pow((smooth(u) - m.gate) * 16, 2));
      flash = Math.max(flash, scanned);
      const moving = u > 0 && u < 1 ? 1 : 0;
      const settled = ease(t, m.to, m.to + 0.12);
      boxes.blend(m.cell, accentColor, inkColor, u <= 0 ? 1 : settled, moving * (0.16 + 0.8 * scanned));
    }

    // Leaving: out of the cell, down the aisle, onto the truck.
    for (const m of built.outbound) {
      const u = span(t, m.from, m.to);
      const s = built.size[m.cell];
      m.trace.at(smooth(u), v);
      const shrink = 1 - ease(u, 0.9, 1);
      boxes.set(m.cell, v.x, v.y, v.z, s[0] * shrink, s[1] * shrink, s[2] * shrink);
      const picked = ease(t, m.from - 0.06, m.from + 0.04);
      boxes.blend(m.cell, inkColor, accentColor, picked, picked * 0.3);
    }
    boxes.commit();

    // The gate's light is not dimmed by the fog, so bring it in with the rest of the drawing.
    const lit = ease(t, 6.25, 6.6);
    built.curtainMat.opacity = (0.09 + 0.4 * flash) * lit;
    (built.flash.material as THREE.SpriteMaterial).opacity = 0.5 * flash * lit;

    // Loaded: the truck pulls out.
    built.truck.position.x = TRUCK_X + 6400 * inCubic(ease(t, 9.28, 9.9));
    built.truck.visible = t < 9.9;
  }, -2);

  return <primitive object={built.g} />;
}
