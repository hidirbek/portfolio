import { useEffect, useRef, type CSSProperties } from 'react';
import { useContent } from '../i18n';
import { onTick, seek } from './clock';
import { span } from './kf';
import { CHAPTERS } from './timeline';

/** The playhead at the bottom of the film: four chapters, each one a button. */
export function Hud() {
  const c = useContent();
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const items = Array.from(el.querySelectorAll<HTMLElement>('[data-ch]'));
    let lastCurrent = -1;
    let lastHidden: boolean | null = null;
    const lastFill: string[] = [];

    return onTick((f) => {
      const hidden = f.outro > 0.35;
      if (hidden !== lastHidden) {
        lastHidden = hidden;
        el.classList.toggle('is-hidden', hidden);
      }
      let current = 0;
      CHAPTERS.forEach((ch, i) => {
        if (f.t >= ch.from) current = i;
        const fill = span(f.t, ch.from, ch.to).toFixed(4);
        if (fill !== lastFill[i]) {
          lastFill[i] = fill;
          items[i]?.style.setProperty('--f', fill);
        }
      });
      if (current !== lastCurrent) {
        lastCurrent = current;
        items.forEach((it, i) => {
          it.classList.toggle('is-current', i === current);
          it.querySelector('button')?.setAttribute('aria-current', i === current ? 'step' : 'false');
        });
      }
    });
  }, []);

  return (
    <nav className="hud" aria-label={c.hud.label} ref={ref}>
      <ol className="hud__list">
        {CHAPTERS.map((ch) => (
          <li className="hud__item" data-ch={ch.id} key={ch.id} style={{ '--w': ch.to - ch.from } as CSSProperties}>
            <button type="button" className="hud__btn" onClick={() => seek(ch.from + (ch.from > 0 ? 0.12 : 0))}>
              <span className="hud__name">{c.hud.chapters[ch.id]}</span>
              <span className="hud__track" aria-hidden="true">
                <i className="hud__fill" />
              </span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
