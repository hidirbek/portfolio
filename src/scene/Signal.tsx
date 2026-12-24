import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { film } from '../film/clock';
import { clamp, ease, span } from '../film/kf';
import { anchor } from './anchors';
import { lineMaterial, reveal, Segs } from './lineart';
import { accentColor, glowTexture, WAREHOUSE } from './shared';

/**
 * The upload: packets leave the antenna and cross to the warehouse. It is the bridge
 * from the device chapter to the systems chapter, and the camera rides along with it.
 */
const FROM = 5.86;
const TO = 6.66;
const COUNT = 9;
const STEPS = 150;

/** Where the packets land: the receiving dock of the warehouse. */
export const DOCK = new THREE.Vector3(WAREHOUSE.x - 1060, WAREHOUSE.y + 120, WAREHOUSE.z + 380);

export function Signal() {
  const built = useMemo(() => {
    const g = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0, 4, -46),
        new THREE.Vector3(0, 60, -230),
        new THREE.Vector3(-150, 900, -2100),
        new THREE.Vector3(DOCK.x + 80, DOCK.y + 620, DOCK.z + 1200),
        DOCK.clone(),
      ],
      false,
      'centripetal',
    );

    const packets = Array.from({ length: COUNT }, () => {
      const mat = new THREE.SpriteMaterial({
        map: glowTexture(),
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        fog: false,
      });
      mat.color = accentColor;
      const s = new THREE.Sprite(mat);
      g.add(s);
      return s;
    });

    const trail = new Segs().build(lineMaterial('accent', 1.2, { opacity: 0.5 }));
    g.add(trail);
    const pts = new Float32Array(STEPS * 6);
    return { g, curve, packets, trail, pts, first: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3() };
  }, []);

  useFrame(() => {
    const t = film.t;
    const on = t > FROM - 0.02 && t < TO + 0.25;
    built.g.visible = on;
    if (!on) return;

    // The curve starts wherever the antenna is right now.
    const start = anchor('antenna').v;
    // (Rebuilt only when it has really moved: the board floats by a millimetre or two.)
    if (start.lengthSq() > 0 && (built.first.lengthSq() === 0 || built.first.distanceTo(start) > 5)) {
      built.first.copy(start);
      built.curve.points[0].copy(start);
      built.curve.points[1].set(start.x, start.y + 56, start.z - 190);
      built.curve.updateArcLengths();
      for (let i = 0; i < STEPS; i++) {
        built.curve.getPoint(i / STEPS, built.a);
        built.curve.getPoint((i + 1) / STEPS, built.b);
        built.pts.set([built.a.x, built.a.y, built.a.z, built.b.x, built.b.y, built.b.z], i * 6);
      }
      built.trail.geometry.setPositions(built.pts);
    }

    const lead = span(t, FROM, TO);
    const fade = 1 - ease(t, TO, TO + 0.22);
    built.packets.forEach((s, i) => {
      const u = clamp(lead * 1.32 - i * 0.04);
      s.visible = u > 0 && u < 1;
      if (!s.visible) return;
      built.curve.getPoint(u * u * (3 - 2 * u), s.position);
      // The scene grows by a factor of fifty on the way; the packets grow with it.
      s.scale.setScalar(5 + Math.pow(u, 1.6) * 170);
      s.material.opacity = Math.min(1, u * 14, (1 - u) * 7) * 0.95;
    });
    const head = clamp(lead * 1.32);
    reveal(built.trail, head * head * (3 - 2 * head));
    built.trail.material.opacity = 0.42 * fade;
  }, -2);

  return <primitive object={built.g} />;
}
