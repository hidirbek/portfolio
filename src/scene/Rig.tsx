import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { captions, TOP_BAR } from '../film/captions';
import { stacked } from '../film/layout';
import { film } from '../film/clock';
import { clamp, lerp, track, track3 } from '../film/kf';
import { room } from '../film/rooms';
import { CAM_FIT, CAM_FOV, CAM_LOOK, CAM_NEAR, CAM_POS, CAM_SX, CAM_SY, CAM_UP, FOG_FAR, FOG_NEAR } from './shots';
import { roomColor, syncRoom, uDpr, uPointScale, uTime } from './shared';
import { usvFollow } from './usvPath';

/** Camera, light and air. Everything here is a function of film time. */
export function Rig() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const setDpr = useThree((s) => s.setDpr);

  const studio = useMemo(() => {
    const g = new THREE.Group();

    const key = new THREE.DirectionalLight(0xffffff, 2.3);
    key.position.set(150, 250, 360);
    key.castShadow = true;
    // Wider than any screen shows of the wall, upright phones included (there the camera stands
    // further back and looks lower): the edge of the shadow map would show as a faint step.
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -560;
    key.shadow.camera.right = 200;
    key.shadow.camera.top = 240;
    key.shadow.camera.bottom = -420;
    key.shadow.camera.near = 20;
    key.shadow.camera.far = 1100;
    key.shadow.radius = 13;
    key.shadow.blurSamples = 22;
    key.shadow.bias = -0.0004;

    const fill = new THREE.DirectionalLight(0xdfe8ff, 0.55);
    fill.position.set(-260, 40, 220);

    const rim = new THREE.DirectionalLight(0xffe0a8, 0);
    rim.position.set(-180, 260, -300);

    // A wall that shows nothing but the badge's shadow.
    const wallMat = new THREE.ShadowMaterial({ color: 0x0c1230, transparent: true, opacity: 0.11 });
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), wallMat);
    wall.position.set(0, 0, -34);
    wall.receiveShadow = true;

    g.add(key, key.target, fill, fill.target, rim, rim.target, wall);
    return { g, key, fill, rim, wall, wallMat };
  }, []);

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    const fog = new THREE.Fog(0xffffff, 3000, 12000);
    fog.color = roomColor;
    scene.fog = fog;
    return () => {
      scene.environment = null;
      scene.fog = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  const pos = useMemo(() => new THREE.Vector3(), []);
  const look = useMemo(() => new THREE.Vector3(), []);
  const dir = useMemo(() => new THREE.Vector3(), []);
  const follow = useMemo(() => new THREE.Vector3(), []);

  // Where the caption starts on an upright screen (a share of the screen height), eased so the
  // picture does not jump when one caption hands over to the next.
  const captionTop = useRef<number | null>(null);

  // Drop the resolution a step if the machine cannot keep up.
  const perf = useRef({ n: 0, sum: 0, dpr: Math.min(window.devicePixelRatio || 1, 2), settled: 0 });

  useFrame((state, delta) => {
    const cam = state.camera as THREE.PerspectiveCamera;
    const t = film.t;
    const { width: w, height: h } = state.size;
    const aspect = w / h;

    gl.toneMapping = THREE.NeutralToneMapping;
    syncRoom();
    uDpr.value = gl.getPixelRatio();
    uTime.value = film.reduced ? 0 : film.time;

    // Camera path.
    track3(t, CAM_POS, pos);
    track3(t, CAM_LOOK, look);
    const fov = track(t, CAM_FOV);
    let sx = track(t, CAM_SX);
    let sy = track(t, CAM_SY);
    const fitAmount = track(t, CAM_FIT);

    // The boat moves; the camera goes with it.
    usvFollow(t, follow);
    pos.add(follow);
    look.add(follow);

    // The shots are framed for a 16:10 screen, subject beside the caption. On a narrower one the
    // camera steps back so the subject still fits its share of the width. Where the page stacks
    // the two (see film/layout.ts) the subject stands above the caption instead: in the middle
    // of what the caption leaves free under the top bar, and small enough to fit there.
    const upright = stacked() ? 1 : 0;
    const capNow = Number.isFinite(captions.top) ? clamp(captions.top / h, 0.3, 0.9) : 0.66;
    captionTop.current =
      captionTop.current === null
        ? capNow
        : lerp(captionTop.current, capNow, 1 - Math.exp(-5 * Math.min(delta, 0.1)));
    const bar = TOP_BAR / h;
    const beside = clamp(1.6 / aspect, 1, 1.76);
    const above = clamp(Math.max(0.93 / aspect, 0.72 / (captionTop.current - bar)), 1, 2.3);
    const fit = 1 + (lerp(beside, above, upright) - 1) * fitAmount;
    const lift = clamp(0.5 - (bar + captionTop.current) / 2, 0.05, 0.3) + track(t, CAM_UP);
    sx *= 1 - upright;
    sy = lerp(sy, lift, upright * clamp(fitAmount * 2));
    dir.subVectors(pos, look);
    const dist = dir.length();
    pos.copy(look).addScaledVector(dir, fit);

    // A little life from the pointer.
    if (!film.reduced) {
      const par = dist * 0.014;
      pos.x += film.px * par;
      pos.y -= film.py * par * 0.6;
    }

    cam.position.copy(pos);
    cam.lookAt(look);
    cam.fov = fov;
    cam.near = track(t, CAM_NEAR);
    cam.far = 90000;
    cam.setViewOffset(w, h, -sx * w, sy * h, w, h);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    uPointScale.value = (h * uDpr.value) / (2 * Math.tan((fov * Math.PI) / 360));

    // Air. Where the camera stepped back for an upright screen, the air goes with it,
    // or the subject would be lost in it.
    const fog = scene.fog as THREE.Fog | null;
    if (fog) {
      fog.near = track(t, FOG_NEAR) * fit;
      fog.far = track(t, FOG_FAR) * fit;
    }

    // Studio light: bright and even in the card room, low with a warm rim inside the device.
    const inDevice = room.mask;
    scene.environmentIntensity = lerp(0.95, 0.82, inDevice);
    studio.key.intensity = lerp(2.3, 2.0, inDevice);
    studio.fill.intensity = lerp(0.55, 1.1, inDevice);
    studio.rim.intensity = 4.2 * inDevice;
    studio.wallMat.opacity = 0.11 * clamp(room.card * 1.4 - 0.4);
    studio.wall.visible = studio.wallMat.opacity > 0.002;
    studio.g.visible = t < 6.6 || t > 14.4;

    // Adaptive resolution.
    const pf = perf.current;
    if (delta < 0.2) {
      pf.n++;
      pf.sum += delta;
      if (pf.n >= 80) {
        const avg = pf.sum / pf.n;
        pf.n = 0;
        pf.sum = 0;
        if (avg > 1 / 38 && pf.dpr > 1) {
          pf.dpr = Math.max(1, pf.dpr - 0.25);
          setDpr(pf.dpr);
        }
      }
    }
  }, -3);

  return <primitive object={studio.g} />;
}
