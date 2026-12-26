import { visitParam } from '../metrika';
import { onTick, type FilmState } from './clock';
import { CHAPTERS, type ChapterId } from './timeline';

/**
 * Tells the visit counter which parts of the page a visitor has seen. A part counts after
 * two seconds spent in it, so a jump from the menu straight to the contacts does not mark
 * the whole film as watched. Each part is reported once per page load.
 */
const DWELL = 2;

const FILM_PART: Record<ChapterId, string> = {
  intro: 'intro',
  badge: 'audio badge',
  retail: 'retail systems',
  usv: 'surface vehicle',
};
/** In page order; the number in front keeps them in that order in the report. */
const PARTS = [...CHAPTERS.map((ch) => FILM_PART[ch.id]), 'work and experience', 'contacts'].map(
  (name, i) => `${i + 1} ${name}`,
);

const spent = PARTS.map(() => 0);
const sent = PARTS.map(() => false);

function partAt(f: FilmState) {
  if (f.contact > 0.5) return PARTS.length - 1;
  if (f.outro > 0.5) return PARTS.length - 2;
  let i = 0;
  CHAPTERS.forEach((ch, k) => {
    if (f.t >= ch.from) i = k;
  });
  return i;
}

export function trackWatched() {
  return onTick((f, dt) => {
    const i = partAt(f);
    if (sent[i]) return;
    spent[i] += dt;
    if (spent[i] < DWELL) return;
    sent[i] = true;
    visitParam('watched', PARTS[i]);
  });
}
