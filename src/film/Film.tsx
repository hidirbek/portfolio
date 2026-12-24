import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { useContent } from '../i18n';
import { measureCaptions } from './captions';
import { film, onTick, seek } from './clock';
import { fitCaptions } from './fit';
import { stacked } from './layout';
import { ease, outCubic, clamp, span } from './kf';
import { BEAT, FADE, FADE_DEFAULT, FILM_LEN, FW_STEPS, type BeatId } from './timeline';
import { TagLayer } from './TagLayer';

const BEAT_IDS = Object.keys(BEAT) as BeatId[];

const idx = (i: number) => ({ '--i': i }) as CSSProperties;

/** A block that rises into place. `i` staggers it against its siblings. */
function Rv({
  i,
  as: Tag = 'p',
  className = '',
  children,
}: {
  i: number;
  as?: 'p' | 'div' | 'ol' | 'dl' | 'ul';
  className?: string;
  children: ReactNode;
}) {
  return (
    <Tag className={`rv ${className}`} style={idx(i)}>
      {children}
    </Tag>
  );
}

/** A title that slides up from behind its own baseline, like a film title card. */
function Title({ i, children, className = '' }: { i: number; children: ReactNode; className?: string }) {
  return (
    <h2 className={`t-title ln ${className}`} style={idx(i)}>
      <span>{children}</span>
    </h2>
  );
}

function Beat({ id, className = '', children }: { id: BeatId; className?: string; children: ReactNode }) {
  return (
    <section className={`beat beat--${id} ${className}`} data-beat={id}>
      {children}
    </section>
  );
}

/**
 * Sizes the hero lines so the widest one fills the column, in any language,
 * and so the whole caption still fits a short screen (a laptop with its toolbars showing).
 */
function Thesis({ lines }: { lines: string[] }) {
  const ref = useRef<HTMLParagraphElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      const col = el.parentElement;
      const beat = col?.parentElement;
      if (!col || !beat) return;
      // Measure at full size: the general fit (fit.ts) runs after this one.
      beat.style.removeProperty('--fit');
      el.style.fontSize = '100px';
      let widest = 1;
      el.querySelectorAll<HTMLElement>('.thesis__t').forEach((s) => {
        widest = Math.max(widest, s.getBoundingClientRect().width);
      });
      const byWidth = (col.clientWidth / widest) * 100;
      // The caption's height grows in a straight line with the size of these lines:
      // two measurements give the size at which it exactly fills the room it has.
      const at100 = col.offsetHeight;
      el.style.fontSize = '50px';
      const perPx = (at100 - col.offsetHeight) / 50;
      const rest = at100 - perPx * 100;
      const pad = getComputedStyle(beat);
      const edge = getComputedStyle(col);
      const room =
        beat.clientHeight -
        parseFloat(pad.paddingTop) -
        parseFloat(pad.paddingBottom) -
        parseFloat(edge.marginTop) -
        parseFloat(edge.marginBottom);
      const byRoom = perPx > 0 ? (room - rest) / perPx : 300;
      // Stacked, the caption shares the screen with the badge above it: a quarter of the height is enough.
      const byHeight = stacked() ? (window.innerHeight * 0.27) / (lines.length * 0.86) : byRoom;
      el.style.fontSize = `${Math.max(34, Math.min(byWidth, byHeight, 300)).toFixed(1)}px`;
    };
    fit();
    document.fonts?.ready.then(fit).catch(() => {});
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [lines]);

  return (
    <p className="thesis" ref={ref}>
      {lines.map((l, i) => (
        <span className="ln" style={idx(i)} key={l}>
          <span>
            <span className="thesis__t">{l}</span>
          </span>
        </span>
      ))}
    </p>
  );
}

export function Film({
  filmRef,
  stageRef,
}: {
  filmRef: RefObject<HTMLDivElement | null>;
  stageRef: RefObject<HTMLDivElement | null>;
}) {
  const c = useContent();

  // Scrub every beat from the film clock.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const els = new Map<BeatId, HTMLElement>();
    stage.querySelectorAll<HTMLElement>('[data-beat]').forEach((el) => {
      els.set(el.dataset.beat as BeatId, el);
    });
    const last = new Map<BeatId, string>();

    const off = onTick((f) => {
      for (const id of BEAT_IDS) {
        const el = els.get(id);
        if (!el) continue;
        const [a, z] = BEAT[id];
        const [fi, fo] = FADE[id] ?? FADE_DEFAULT;
        // The hero opens on a timer; everything after it is driven by the scroll.
        const enter = id === 'hero' ? outCubic(clamp((f.time - 0.15) / 1.3)) : ease(f.t, a, a + fi);
        const leave = id === 'outro' ? 0 : ease(f.t, z - fo, z);
        const on = f.t >= a && f.t <= z && enter > 0.001 && leave < 0.999;
        const key = on ? `${enter.toFixed(3)}|${leave.toFixed(3)}|${span(f.t, a, z).toFixed(3)}` : 'off';
        if (last.get(id) === key) continue;
        last.set(id, key);
        el.classList.toggle('is-on', on);
        if (on) {
          el.style.setProperty('--in', enter.toFixed(3));
          el.style.setProperty('--out', leave.toFixed(3));
          el.style.setProperty('--p', span(f.t, a, z).toFixed(3));
        }
      }
    });

    // The scene composes itself around the captions: tell it where they are, a few times a second.
    let tick = 0;
    const offCaptions = onTick(() => {
      if (tick++ % 8 === 0) measureCaptions(stage);
    });

    // Keyboard users tab into text that is not on screen yet: bring the film to it.
    const onFocus = (e: FocusEvent) => {
      const beat = (e.target as HTMLElement).closest<HTMLElement>('[data-beat]');
      if (!beat || beat.classList.contains('is-on')) return;
      const [a, z] = BEAT[beat.dataset.beat as BeatId];
      seek(clamp((Math.max(a, 0) + Math.min(z, FILM_LEN)) / 2, 0, FILM_LEN));
    };
    stage.addEventListener('focusin', onFocus);

    return () => {
      off();
      offCaptions();
      stage.removeEventListener('focusin', onFocus);
    };
  }, [stageRef]);

  // Every caption has to fit its screen, whatever the size and the language.
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let frame = 0;
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => fitCaptions(stage));
    };
    fitCaptions(stage);
    document.fonts?.ready.then(() => fitCaptions(stage)).catch(() => {});
    window.addEventListener('resize', later);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', later);
    };
  }, [stageRef, c]);

  // --k: where a step of the pipeline starts, --k2: where the next one takes over, --n: its place in the row.
  const fwStyle = (k: number) => ({ '--k': FW_STEPS[k], '--k2': FW_STEPS[k + 1] ?? 9, '--n': k }) as CSSProperties;

  return (
    <div className="film" id="top" ref={filmRef} style={{ '--len': FILM_LEN + 1 } as CSSProperties}>
      <div className="film__stage" ref={stageRef}>
        <Beat id="hero" className="beat--lb">
          <div className="beat__col beat__col--hero">
            <h1 className="t-name rv" style={idx(0)}>
              {c.hero.h1}
            </h1>
            <Thesis lines={c.hero.thesis} />
            <Rv i={3} className="t-lede">
              {c.hero.lede}
            </Rv>
            <Rv i={4} className="hint">
              <span className="hint__line" aria-hidden="true" />
              {c.hero.hint}
            </Rv>
          </div>
        </Beat>

        <Beat id="about" className="beat--l">
          <div className="beat__col">
            <Rv i={0} className="t-big">
              {c.about.lines[0]}
            </Rv>
            <Rv i={1} className="t-lede">
              {c.about.lines[1]}
            </Rv>
            <Rv i={2} className="t-note">
              {c.about.hint}
            </Rv>
          </div>
        </Beat>

        <Beat id="badge" className="beat--l">
          <div className="beat__col">
            <Title i={0}>{c.badge.title}</Title>
            <Rv i={1} className="t-kind">
              {c.badge.kind}
            </Rv>
            <Rv i={2} className="t-body">
              {c.badge.body}
            </Rv>
            <Rv i={3} className="t-note">
              {c.badge.note}
            </Rv>
          </div>
        </Beat>

        <Beat id="hardware" className="beat--lt">
          <div className="beat__col beat__col--narrow">
            <Title i={0}>{c.hardware.title}</Title>
            <Rv i={1} className="t-body">
              {c.hardware.body}
            </Rv>
          </div>
        </Beat>

        <Beat id="firmware" className="beat--lt">
          <div className="beat__col beat__col--narrow">
            <Title i={0}>{c.firmware.title}</Title>
            <Rv i={1} className="t-body">
              {c.firmware.body}
            </Rv>
          </div>
          <Rv i={2} as="div" className="pipe">
            <ol className="pipe__steps">
              {c.firmware.steps.map((s, k) => (
                <li className="pipe__step" style={fwStyle(k)} key={s.name}>
                  <span className="pipe__pad" aria-hidden="true" />
                  <span className="pipe__text">
                    <span className="pipe__name">{s.name}</span>
                    <span className="pipe__detail">{s.detail}</span>
                  </span>
                </li>
              ))}
            </ol>
            <p className="pipe__tail">{c.firmware.tail}</p>
          </Rv>
        </Beat>

        <Beat id="retail" className="beat--lb">
          <div className="beat__col beat__col--wide">
            <Title i={0} className="t-title--xl">
              {c.retail.title}
            </Title>
            <Rv i={1} className="t-lede">
              {c.retail.body}
            </Rv>
          </div>
        </Beat>

        <Beat id="wms1" className="beat--l">
          <div className="beat__col">
            <Title i={0}>{c.wms.beats[0].title}</Title>
            <Rv i={1} className="t-body">
              {c.wms.beats[0].body}
            </Rv>
            <Rv i={2} className="t-stack">
              {c.wms.stack}
            </Rv>
          </div>
        </Beat>

        <Beat id="wms2" className="beat--l">
          <div className="beat__col">
            <Title i={0}>{c.wms.beats[1].title}</Title>
            <Rv i={1} className="t-body">
              {c.wms.beats[1].body}
            </Rv>
          </div>
        </Beat>

        <Beat id="wms3" className="beat--l">
          <div className="beat__col">
            <Title i={0}>{c.wms.beats[2].title}</Title>
            <Rv i={1} className="t-body">
              {c.wms.beats[2].body}
            </Rv>
            <Rv i={2} as="dl" className="facts">
              {c.wms.facts.map((f) => (
                <div key={f.k}>
                  <dt>{f.k}</dt>
                  <dd>{f.v}</dd>
                </div>
              ))}
            </Rv>
          </div>
        </Beat>

        <Beat id="shop" className="beat--r">
          <div className="beat__col">
            <Title i={0}>{c.shop.title}</Title>
            <Rv i={1} className="t-kind">
              <a href={`https://${c.shop.url}`} target="_blank" rel="noreferrer">
                {c.shop.url}
              </a>
            </Rv>
            <Rv i={2} className="t-body">
              {c.shop.body}
            </Rv>
            <Rv i={3} className="t-stack">
              {c.shop.stack}
            </Rv>
          </div>
        </Beat>

        <Beat id="money" className="beat--lb">
          <div className="beat__col beat__col--pair">
            {c.money.items.map((m, i) => (
              <div key={m.title}>
                <Title i={i}>{m.title}</Title>
                <Rv i={i + 1} className="t-body">
                  {m.body}
                </Rv>
              </div>
            ))}
          </div>
        </Beat>

        <Beat id="loyalty" className="beat--l">
          <div className="beat__col">
            <Title i={0}>{c.loyalty.title}</Title>
            <Rv i={1} className="t-kind">
              {c.loyalty.kind}
            </Rv>
            <Rv i={2} className="t-body">
              {c.loyalty.body}
            </Rv>
            <Rv i={3} as="dl" className="facts facts--two">
              {c.loyalty.facts.map((f) => (
                <div key={f.k}>
                  <dt>{f.k}</dt>
                  <dd>{f.v}</dd>
                </div>
              ))}
            </Rv>
          </div>
        </Beat>

        <Beat id="usv1" className="beat--l">
          <div className="beat__col">
            <Title i={0}>{c.usv.beats[0].title}</Title>
            <Rv i={1} className="t-body">
              {c.usv.beats[0].body}
            </Rv>
            <Rv i={2} className="t-stack">
              {c.usv.stack}
            </Rv>
          </div>
        </Beat>

        <Beat id="usv2" className="beat--l">
          <div className="beat__col">
            <Title i={0}>{c.usv.beats[1].title}</Title>
            <Rv i={1} className="t-body">
              {c.usv.beats[1].body}
            </Rv>
            <Rv i={2} className="t-note">
              {c.usv.note}
            </Rv>
          </div>
        </Beat>

        <Beat id="outro" className="beat--l">
          <div className="beat__col">
            <Title i={0} className="t-title--xl">
              {c.outro.title}
            </Title>
            <Rv i={1} className="t-lede">
              {c.outro.body}
            </Rv>
          </div>
        </Beat>

        <TagLayer />
      </div>
    </div>
  );
}

/** Used by the 3D scene to know whether the hero text has finished arriving. */
export const heroTextIn = () => outCubic(clamp((film.time - 0.15) / 1.3));
