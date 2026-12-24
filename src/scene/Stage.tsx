import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import type { Content } from '../content';
import { Badge } from './Badge';
import { Ground } from './Ground';
import { Network } from './Network';
import { Phone } from './Phone';
import { Rig } from './Rig';
import { Sea } from './Sea';
import { Shop } from './Shop';
import { Signal } from './Signal';
import { TagProjector } from './TagProjector';
import { Warehouse } from './Warehouse';

/**
 * The 3D stage behind the page. It has no state of its own: every object reads the
 * film clock each frame. Text content arrives as props because this is a separate React tree.
 */
export default function Stage({ c }: { c: Content }) {
  return (
    <Canvas
      dpr={[1, 2]}
      shadows="variance"
      resize={{ scroll: false }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', toneMapping: THREE.NeutralToneMapping }}
      camera={{ fov: 28, near: 4, far: 90000, position: [0, 16, 402] }}
      onCreated={(state) => {
        // Development only: lets the console render single frames (`__r3f.advance(now)`).
        if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__r3f = state;
      }}
    >
      <Rig />
      <Badge card={c.card} />
      <Signal />
      <Ground />
      <Warehouse />
      <Network />
      <Shop url={c.shop.url} />
      <Phone ui={c.loyalty.ui} />
      <Sea />
      <TagProjector />
    </Canvas>
  );
}
