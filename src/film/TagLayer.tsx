import { useContent } from '../i18n';
import type { HardwareTag, UsvTag, WmsTag } from '../content';
import { tagRef } from './tags';

/** Which way each label leaves its anchor: n/s = up/down, e/w = right/left. */
type Dir = 'ne' | 'nw' | 'se' | 'sw';

const HW: Record<HardwareTag, Dir> = {
  esp: 'ne',
  mic1: 'ne',
  sd: 'se',
  button: 'se',
  usb: 'se',
  mic2: 'se',
  battery: 'sw',
  card: 'nw',
};

const WMS: Record<WmsTag, Dir> = {
  receiving: 'sw',
  gate: 'ne',
  racks: 'ne',
  dispatch: 'sw',
};

const USV: Record<UsvTag, Dir> = {
  lidar: 'ne',
  camera: 'ne',
  lora: 'nw',
  fc: 'se',
  jetson: 'nw',
};

function Tag({ id, dir, children }: { id: string; dir: Dir; children: string }) {
  return (
    <div className={`tag tag--${dir}`} ref={tagRef(id)} data-tag={id}>
      <i className="tag__dot" />
      <i className="tag__lead" />
      <span className="tag__label">{children}</span>
    </div>
  );
}

/** Every label that points into the 3D scene. The scene moves them; this only writes the words. */
export function TagLayer() {
  const c = useContent();
  return (
    <div className="tags" aria-hidden="true">
      {(Object.keys(HW) as HardwareTag[]).map((k) => (
        <Tag key={k} id={`hw.${k}`} dir={HW[k]}>
          {c.hardware.tags[k]}
        </Tag>
      ))}
      {(Object.keys(WMS) as WmsTag[]).map((k) => (
        <Tag key={k} id={`wms.${k}`} dir={WMS[k]}>
          {c.wms.tags[k]}
        </Tag>
      ))}
      {(Object.keys(USV) as UsvTag[]).map((k) => (
        <Tag key={k} id={`usv.${k}`} dir={USV[k]}>
          {c.usv.tags[k]}
        </Tag>
      ))}
      {c.loyalty.chips.map((chip, i) => (
        <div className="chip" ref={tagRef(`chip.${i}`)} key={chip}>
          {chip}
        </div>
      ))}
    </div>
  );
}
