import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { film } from '../film/clock';
import { clamp, ease, span } from '../film/kf';
import { faceMaterial, Glows, lineMaterial, reveal, Segs } from './lineart';
import { HUB, SHOP_AT } from './Network';
import { accentColor, inkColor, WAREHOUSE } from './shared';

/**
 * The online shop: a browser window standing at the edge of the network.
 * Products are bought one after another, and each order flies off to the warehouse.
 */
const WIDTH = 1640;
const HEIGHT = 1080;
const FOOT = 150;
const COLS = 4;
const ROWS = 2;

/** Film times at which an order is placed, and the tile that is bought. */
const ORDERS: readonly (readonly [number, number])[] = [
  [10.06, 1],
  [10.17, 6],
  [10.28, 3],
  [10.39, 4],
  [10.5, 2],
];

const TSHIRT: readonly (readonly [number, number])[] = [
  [-0.5, 0.3],
  [-0.22, 0.5],
  [-0.09, 0.4],
  [0.09, 0.4],
  [0.22, 0.5],
  [0.5, 0.3],
  [0.39, 0.1],
  [0.25, 0.18],
  [0.25, -0.5],
  [-0.25, -0.5],
  [-0.25, 0.18],
  [-0.39, 0.1],
];
const DRESS: readonly (readonly [number, number])[] = [
  [-0.17, 0.5],
  [-0.06, 0.38],
  [0.06, 0.38],
  [0.17, 0.5],
  [0.13, 0.16],
  [0.4, -0.5],
  [-0.4, -0.5],
  [-0.13, 0.16],
];

function label(text: string) {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 96;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const paint = () => {
    const c = cv.getContext('2d');
    if (!c) return;
    c.clearRect(0, 0, cv.width, cv.height);
    c.fillStyle = '#fff';
    c.font = '600 64px "Sofia Sans Condensed Variable", "Arial Narrow", sans-serif';
    c.textBaseline = 'middle';
    c.fillText(text, 4, 50);
    tex.needsUpdate = true;
  };
  paint();
  document.fonts?.load('600 64px "Sofia Sans Condensed Variable"', text).then(paint).catch(() => {});
  return tex;
}

export function Shop({ url }: { url: string }) {
  const built = useMemo(() => {
    const g = new THREE.Group();
    g.position.set(WAREHOUSE.x + SHOP_AT.x, WAREHOUSE.y, WAREHOUSE.z + SHOP_AT.z);
    g.rotation.y = 0.49;

    const x0 = -WIDTH / 2;
    const x1 = WIDTH / 2;
    const y0 = FOOT;
    const y1 = FOOT + HEIGHT;
    const bar = y1 - 112;

    // The screen hides whatever stands behind it.
    const face = new THREE.Mesh(new THREE.PlaneGeometry(WIDTH, HEIGHT), faceMaterial);
    face.position.set(0, (y0 + y1) / 2, -3);

    const frame = new Segs();
    frame.rectXY(x0, y0, x1, y1, 0);
    frame.line(x0, bar, 0, x1, bar, 0);
    // Stand.
    frame.line(-640, y0, 0, -640, 0, 0).line(640, y0, 0, 640, 0, 0);
    frame.rectXZ(-760, -110, 760, 110, 3);
    // Window buttons and the address field.
    const ring = (cx: number, cy: number, r: number, n = 14) => {
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2;
        const a1 = ((i + 1) / n) * Math.PI * 2;
        frame.line(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r, 0, cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, 0);
      }
    };
    for (let i = 0; i < 3; i++) ring(x0 + 66 + i * 52, bar + 56, 15);
    frame.rectXY(x0 + 226, bar + 24, x1 - 300, bar + 88, 0);
    // Basket, top right.
    const bx = x1 - 150;
    const by = bar + 58;
    frame.path(
      [
        [bx - 62, by + 34, 0],
        [bx - 40, by + 34, 0],
        [bx - 22, by - 22, 0],
        [bx + 44, by - 22, 0],
        [bx + 58, by + 18, 0],
        [bx - 34, by + 18, 0],
      ],
      false,
    );
    ring(bx - 12, by - 40, 9, 8);
    ring(bx + 36, by - 40, 9, 8);

    // Products.
    const gap = 48;
    const padX = 60;
    const gridTop = bar - 54;
    const gridBottom = y0 + 54;
    const tw = (WIDTH - padX * 2 - gap * (COLS - 1)) / COLS;
    const th = (gridTop - gridBottom - gap * (ROWS - 1)) / ROWS;
    const tiles: { x: number; y: number }[] = [];
    const grid = new Segs();
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const tx = x0 + padX + c * (tw + gap);
        const ty = gridTop - r * (th + gap) - th;
        tiles.push({ x: tx + tw / 2, y: ty + th / 2 });
        grid.rectXY(tx, ty, tx + tw, ty + th, 0);
        // Picture: a garment, drawn in outline.
        const shape = (r * COLS + c) % 3 === 1 ? DRESS : TSHIRT;
        const s = Math.min(tw, th * 0.62) * 0.62;
        const cx = tx + tw / 2;
        const cy = ty + th * 0.63;
        grid.path(
          shape.map(([px, py]) => [cx + px * s, cy + py * s, 0] as const),
          true,
        );
        // Name and price.
        grid.line(tx + 30, ty + 80, 0, tx + tw * 0.66, ty + 80, 0);
        grid.line(tx + 30, ty + 44, 0, tx + tw * 0.36, ty + 44, 0);
      }
    }

    const frameLines = frame.build(lineMaterial('ink', 1.3));
    const gridLines = grid.build(lineMaterial('ink', 1.1));

    // The address.
    const text = new THREE.Mesh(
      new THREE.PlaneGeometry(600, 56.25),
      new THREE.MeshBasicMaterial({ map: label(url), transparent: true, depthWrite: false, toneMapped: false }),
    );
    (text.material as THREE.MeshBasicMaterial).color = inkColor;
    text.position.set(x0 + 250 + 300, bar + 55, 1);

    // A bought product lights up.
    const fills = ORDERS.map(([, tile]) => {
      const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
      mat.color = accentColor;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(tw, th), mat);
      m.position.set(tiles[tile].x, tiles[tile].y, -1);
      g.add(m);
      return m;
    });

    g.add(face, frameLines, gridLines, text);

    // Orders travel in world space, from the tile to the warehouse roof.
    const orders = new Glows(ORDERS.length + 1, accentColor);
    g.updateMatrixWorld(true);
    const from = ORDERS.map(([, tile]) => g.localToWorld(new THREE.Vector3(tiles[tile].x, tiles[tile].y, 20)));
    const basket = g.localToWorld(new THREE.Vector3(bx + 10, by, 20));
    const to = new THREE.Vector3(WAREHOUSE.x + HUB[0], WAREHOUSE.y + HUB[1], WAREHOUSE.z + HUB[2]);

    return { g, face, frameLines, gridLines, text, fills, orders, from, to, basket, v: new THREE.Vector3() };
  }, [url]);

  useFrame(() => {
    const t = film.t;
    const on = t > 9.66 && t < 10.86;
    built.g.visible = on;
    built.orders.points.visible = on;
    if (!on) return;

    const draw = ease(t, 9.72, 10.02) * (1 - ease(t, 10.62, 10.8));
    reveal(built.frameLines, draw);
    reveal(built.gridLines, clamp(draw * 1.25 - 0.25));
    built.face.visible = draw > 0.02;
    (built.text.material as THREE.MeshBasicMaterial).opacity = clamp(draw * 3 - 2);

    let landed = 0;
    ORDERS.forEach(([at], i) => {
      const flash = span(t, at, at + 0.05) * (1 - span(t, at + 0.05, at + 0.2));
      (built.fills[i].material as THREE.MeshBasicMaterial).opacity = 0.85 * flash * draw;
      // Leaves the tile, rises over the network, lands on the warehouse.
      const u = span(t, at + 0.03, at + 0.4);
      if (u <= 0 || u >= 1) built.orders.hide(i);
      else {
        const e = u * u * (3 - 2 * u);
        built.v.lerpVectors(built.from[i], built.to, e);
        built.v.y += Math.sin(Math.PI * e) * 900;
        built.orders.set(i, built.v.x, built.v.y, built.v.z, 190, Math.min(1, u * 12, (1 - u) * 8));
      }
      landed = Math.max(landed, flash);
    });
    // The basket blinks with every order.
    built.orders.set(ORDERS.length, built.basket.x, built.basket.y, built.basket.z, 230, 0.75 * landed * draw);
    built.orders.commit();
  }, -2);

  return (
    <>
      <primitive object={built.g} />
      <primitive object={built.orders.points} />
    </>
  );
}
