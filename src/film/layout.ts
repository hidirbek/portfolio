/**
 * One film, two layouts. "Stacked" puts the picture on top and the caption under it: upright
 * screens, and narrow windows that are not much wider than they are tall. Everything else,
 * a phone on its side included, sets the caption beside the picture.
 *
 * The stylesheet makes the same test: keep STACKED in step with the media query in film.css.
 */
export const STACKED = '(max-aspect-ratio: 10/11), (max-width: 760px) and (max-aspect-ratio: 13/10)';

const query = typeof window !== 'undefined' && 'matchMedia' in window ? window.matchMedia(STACKED) : null;

export const stacked = () => query?.matches ?? false;
