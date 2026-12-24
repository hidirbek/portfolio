import { Vector3 } from 'three';
import { eachTagElement } from '../film/tags';

/**
 * The 3D half of the callouts. A set writes a world position and a visibility for each
 * anchor every frame; the projector turns that into a screen position for the label.
 */
export interface Anchor {
  v: Vector3;
  on: number;
}

const anchors = new Map<string, Anchor>();

export function anchor(id: string): Anchor {
  let a = anchors.get(id);
  if (!a) {
    a = { v: new Vector3(), on: 0 };
    anchors.set(id, a);
  }
  return a;
}

export function eachTag(fn: (el: HTMLElement, a: Anchor) => void) {
  eachTagElement((el, id) => {
    const a = anchors.get(id);
    if (a) fn(el, a);
  });
}
