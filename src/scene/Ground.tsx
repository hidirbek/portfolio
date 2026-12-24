import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { film } from '../film/clock';
import { ease } from '../film/kf';
import { dimColor, GROUND_Y, inkColor, roomColor, SEA, uDpr } from './shared';

/**
 * The floor of the blueprint room: drawing-paper grid as far as the fog allows.
 * Out at the sea set the same grid starts to move, and becomes the water.
 */
export const SEA_SIZE = 15000;

/** Wave height at a point of the sea, the same formula the shader uses. */
export function waveHeight(x: number, z: number, tau: number) {
  return (
    Math.sin(x * 0.0026 + tau * 1.1) * 34 +
    Math.sin(z * 0.0034 - tau * 0.9) * 24 +
    Math.sin((x + z) * 0.0061 + tau * 1.7) * 10
  );
}

/** Sea time: the waves keep moving slowly even when the scroll stops. */
export const seaTime = () => film.t * 1.6 + (film.reduced ? 0 : film.time * 0.85);

const vertex = /* glsl */ `
  uniform float uTau;
  uniform float uWave;
  uniform vec3 uSea; // centre x, centre z, half size
  varying vec3 vWorld;
  #include <common>
  #include <fog_pars_vertex>
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    #ifdef WAVES
      vec2 q = abs(wp.xz - uSea.xy) / uSea.z;
      float m = 1.0 - smoothstep(0.6, 0.97, max(q.x, q.y));
      wp.y += uWave * m * (
        sin(wp.x * 0.0026 + uTau * 1.1) * 34.0 +
        sin(wp.z * 0.0034 - uTau * 0.9) * 24.0 +
        sin((wp.x + wp.z) * 0.0061 + uTau * 1.7) * 10.0
      );
    #endif
    vWorld = wp.xyz;
    vec4 mvPosition = viewMatrix * wp;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const fragment = /* glsl */ `
  uniform vec3 uBg;
  uniform vec3 uLine;
  uniform vec3 uSea;
  uniform float uCell;
  uniform float uMinor;
  uniform float uMajor;
  uniform float uOn;
  uniform float uPx;
  varying vec3 vWorld;
  #include <common>
  #include <fog_pars_fragment>

  float grid(vec2 g, float px) {
    vec2 d = max(fwidth(g), vec2(1e-6));
    vec2 a = abs(fract(g - 0.5) - 0.5) / d;
    float l = 1.0 - smoothstep(px - 0.6, px + 0.6, min(a.x, a.y));
    // Fade the lines out before they get close enough together to shimmer.
    return l * (1.0 - smoothstep(0.08, 0.4, max(d.x, d.y)));
  }

  void main() {
    #ifndef WAVES
      // The sea has its own, finer sheet: leave its place empty here.
      vec2 q = abs(vWorld.xz - uSea.xy);
      if (max(q.x, q.y) < uSea.z) discard;
    #endif
    float minor = grid(vWorld.xz / uCell, uPx) * uMinor;
    float major = grid(vWorld.xz / (uCell * 5.0), uPx * 1.25) * uMajor;
    vec3 col = mix(uBg, uLine, max(minor, major) * uOn);
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

function gridMaterial(waves: boolean, minor: number, major: number, line: THREE.Color) {
  const m = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uBg: { value: null },
        uLine: { value: null },
        uSea: { value: new THREE.Vector3(SEA.x, SEA.z, SEA_SIZE / 2) },
        uCell: { value: 250 },
        uMinor: { value: minor },
        uMajor: { value: major },
        uOn: { value: 0 },
        uPx: { value: 1 },
        uTau: { value: 0 },
        uWave: { value: 1 },
      },
    ]),
    defines: waves ? { WAVES: '' } : {},
    vertexShader: vertex,
    fragmentShader: fragment,
    fog: true,
    toneMapped: false,
  });
  m.uniforms.uBg.value = roomColor;
  m.uniforms.uLine.value = line;
  return m;
}

export function Ground() {
  const built = useMemo(() => {
    const g = new THREE.Group();

    const floorMat = gridMaterial(false, 0.22, 0.42, dimColor);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(160000, 160000, 1, 1), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(SEA.x * 0.3, GROUND_Y, -8000);
    floor.frustumCulled = false;

    const seaMat = gridMaterial(true, 0.26, 0.6, inkColor);
    seaMat.uniforms.uCell.value = 125;
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(SEA_SIZE, SEA_SIZE, 240, 240), seaMat);
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(SEA.x, GROUND_Y, SEA.z);
    sea.frustumCulled = false;

    g.add(floor, sea);
    return { g, floorMat, seaMat };
  }, []);

  useFrame(() => {
    const t = film.t;
    const on = ease(t, 6.08, 6.6) * (1 - ease(t, 14.28, 14.45));
    built.g.visible = on > 0.001;
    if (!built.g.visible) return;
    const px = 0.8 * uDpr.value;
    built.floorMat.uniforms.uOn.value = on;
    built.floorMat.uniforms.uPx.value = px;
    built.seaMat.uniforms.uOn.value = on;
    built.seaMat.uniforms.uPx.value = px;
    built.seaMat.uniforms.uTau.value = seaTime();
  }, -2);

  return <primitive object={built.g} />;
}
