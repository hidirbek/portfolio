/**
 * Where the film's captions are on screen. The 3D scene needs to know: on upright screens it moves
 * the subject into the space the caption leaves free, and callout labels keep off the words.
 * A caption only moves when the beat changes, so it is measured a few times a second, not every frame.
 */
export const captions = {
  /** Left, top, right and bottom of each caption that is showing, in viewport pixels. */
  rects: [] as number[],
  /** The top edge of the highest one; Infinity while there is none. */
  top: Number.POSITIVE_INFINITY,
};

/** Height of the top bar: nothing is placed under it. */
export const TOP_BAR = 62;

export function measureCaptions(stage: HTMLElement) {
  const { rects } = captions;
  rects.length = 0;
  let top = Number.POSITIVE_INFINITY;
  stage.querySelectorAll('.beat.is-on .beat__col, .beat.is-on .pipe').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    rects.push(r.left, r.top, r.right, r.bottom);
    top = Math.min(top, r.top);
  });
  captions.top = top;
}
