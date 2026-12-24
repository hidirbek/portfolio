/**
 * Callout labels are HTML, but they point at things in the 3D scene. This is the HTML half:
 * the page registers each label's element here, and the scene (scene/anchors.ts) moves it.
 * Nothing in this file touches three.js, so the text can load before the scene does.
 */
const elements = new Map<string, HTMLElement>();

/** Ref callback for a label. */
export function tagRef(id: string) {
  return (el: HTMLElement | null) => {
    if (el) elements.set(id, el);
    else elements.delete(id);
  };
}

export function eachTagElement(fn: (el: HTMLElement, id: string) => void) {
  elements.forEach(fn);
}
