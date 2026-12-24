import { film } from './clock';

/**
 * Keeps every caption inside the room its beat gives it. On a screen that is short for the
 * text (a phone on its side, a small laptop window, a long translation) the caption is set in
 * smaller type until it fits. The column keeps its width, so smaller type also means fewer
 * lines, and the type never has to shrink far.
 *
 * The scale is the --fit property of the beat; film.css applies it to the caption's blocks.
 */
const SMALLEST = 0.6;
/** Pixels kept between the caption and the pipeline pinned under it. */
const BETWEEN = 14;

function fitBeat(beat: HTMLElement) {
  beat.style.removeProperty('--fit');
  const col = beat.querySelector<HTMLElement>('.beat__col');
  // As a plain page the captions simply follow one another: nothing to fit.
  if (!col || film.plain) return;

  const box = getComputedStyle(beat);
  const edge = getComputedStyle(col);
  const padBottom = parseFloat(box.paddingBottom);
  let room =
    beat.clientHeight - parseFloat(box.paddingTop) - padBottom - parseFloat(edge.marginTop) - parseFloat(edge.marginBottom);

  // The firmware beat has a second block, the pipeline: the two share the height.
  const pipe = beat.querySelector<HTMLElement>('.pipe');
  let between = 0;
  if (pipe) {
    if (getComputedStyle(pipe).position === 'absolute') {
      // Pinned to the bottom, a little above the edge of the beat's own room.
      room -= beat.clientHeight - padBottom - (pipe.offsetTop + pipe.offsetHeight);
      between = BETWEEN;
    } else {
      between = parseFloat(box.rowGap) || 0;
    }
  }
  const height = () => col.offsetHeight + (pipe ? pipe.offsetHeight + between : 0);
  if (height() <= room + 0.5) return;

  let fits = SMALLEST;
  let tooBig = 1;
  for (let i = 0; i < 7; i++) {
    const mid = (fits + tooBig) / 2;
    beat.style.setProperty('--fit', mid.toFixed(3));
    if (height() <= room) fits = mid;
    else tooBig = mid;
  }
  beat.style.setProperty('--fit', fits.toFixed(3));
}

export function fitCaptions(stage: HTMLElement) {
  stage.querySelectorAll<HTMLElement>('.beat').forEach(fitBeat);
}
