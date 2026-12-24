import Lenis from 'lenis';
import { FILM_LEN } from './timeline';
import { clamp } from './kf';

/**
 * One clock for the whole page. It turns the scroll position into film time,
 * smooths it, and calls every subscriber once per frame. The DOM beats and the
 * 3D scene both read the same `film` object, so text and picture stay in sync.
 */
export interface FilmState {
  /** Smoothed film time in screens, 0 … FILM_LEN. */
  t: number;
  /** Film time straight from the scroll position. */
  target: number;
  /** Change of t per second. */
  vel: number;
  /** 0 → 1 while the film stage scrolls away and the document part takes over. */
  outro: number;
  /** 0 → 1 while the contact section comes into view. */
  contact: number;
  /** 0 → 1 once, after the 3D model has loaded. */
  intro: number;
  /** Seconds since the clock started. */
  time: number;
  w: number;
  h: number;
  /** Smoothed pointer position, -1 … 1 on both axes. */
  px: number;
  py: number;
  reduced: boolean;
  ready: boolean;
  /** No 3D scene: the film is laid out as an ordinary page and its time stands still. */
  plain: boolean;
}

export const film: FilmState = {
  t: 0,
  target: 0,
  vel: 0,
  outro: 0,
  contact: 0,
  intro: 0,
  time: 0,
  w: 1,
  h: 1,
  px: 0,
  py: 0,
  reduced: false,
  ready: false,
  plain: false,
};

type Tick = (f: FilmState, dt: number) => void;
const ticks = new Set<Tick>();

export function onTick(fn: Tick) {
  ticks.add(fn);
  return () => {
    ticks.delete(fn);
  };
}

let lenis: Lenis | null = null;
let filmEl: HTMLElement | null = null;
let stageEl: HTMLElement | null = null;
let contactEl: HTMLElement | null = null;
let filmTop = 0;
let filmScroll = 1;
let stageH = 1;
let contactTop = Number.POSITIVE_INFINITY;
let raf = 0;
let last = 0;
let pointerX = 0;
let pointerY = 0;

function measure() {
  film.w = window.innerWidth;
  film.h = window.innerHeight;
  if (!filmEl || !stageEl) return;
  stageH = stageEl.offsetHeight || film.h;
  filmTop = filmEl.getBoundingClientRect().top + window.scrollY;
  filmScroll = Math.max(1, filmEl.offsetHeight - stageH);
  contactTop = contactEl ? contactEl.getBoundingClientRect().top + window.scrollY : Number.POSITIVE_INFINITY;
}

function frame(now: number) {
  raf = requestAnimationFrame(frame);
  const dt = Math.min(0.1, Math.max(0.001, (now - last) / 1000));
  last = now;
  lenis?.raf(now);
  advance(dt);
}

/** One step of the clock. */
function advance(dt: number) {
  const y = window.scrollY;
  // As a plain page the film has no length to scroll through: it stays on its first frame,
  // or the rooms would flash past with the first turn of the wheel.
  film.target = film.plain ? 0 : clamp((y - filmTop) / filmScroll) * FILM_LEN;
  const prev = film.t;
  const k = film.reduced ? 60 : 9;
  film.t += (film.target - film.t) * (1 - Math.exp(-k * dt));
  if (Math.abs(film.target - film.t) < 0.0005) film.t = film.target;
  film.vel = (film.t - prev) / dt;

  film.outro = clamp((y - (filmTop + filmScroll)) / stageH);
  film.contact = clamp((y + film.h - contactTop) / (film.h * 0.8));
  film.time += dt;
  if (film.ready && film.intro < 1) film.intro = Math.min(1, film.intro + dt / 1.5);

  const pk = 1 - Math.exp(-4.5 * dt);
  film.px += (pointerX - film.px) * pk;
  film.py += (pointerY - film.py) * pk;

  ticks.forEach((fn) => fn(film, dt));
}

function onPointer(e: PointerEvent) {
  if (e.pointerType === 'touch') return;
  pointerX = (e.clientX / window.innerWidth) * 2 - 1;
  pointerY = (e.clientY / window.innerHeight) * 2 - 1;
}

export function startClock(els: { film: HTMLElement; stage: HTMLElement; contact: HTMLElement | null }) {
  filmEl = els.film;
  stageEl = els.stage;
  contactEl = els.contact;

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const applyMotion = () => {
    film.reduced = motion.matches;
    if (film.reduced) {
      lenis?.destroy();
      lenis = null;
    } else if (!lenis) {
      lenis = new Lenis({ lerp: 0.13, smoothWheel: true, anchors: true, autoRaf: false });
    }
  };
  applyMotion();
  motion.addEventListener('change', applyMotion);

  measure();
  const ro = new ResizeObserver(measure);
  ro.observe(document.body);
  window.addEventListener('resize', measure);
  window.addEventListener('pointermove', onPointer, { passive: true });

  // Start already at the right frame when the page is reloaded halfway down.
  film.target = film.plain ? 0 : clamp((window.scrollY - filmTop) / filmScroll) * FILM_LEN;
  film.t = film.target;

  last = performance.now();
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    motion.removeEventListener('change', applyMotion);
    window.removeEventListener('resize', measure);
    window.removeEventListener('pointermove', onPointer);
    lenis?.destroy();
    lenis = null;
  };
}

function scrollTo(top: number) {
  if (lenis) lenis.scrollTo(top, { duration: 1.6 });
  else window.scrollTo({ top, behavior: 'auto' });
}

/** Jump the film to time t (in screens). */
export function seek(t: number) {
  scrollTo(filmTop + clamp(t / FILM_LEN) * filmScroll);
}

/** Scroll to an element below the film. */
export function scrollToEl(el: HTMLElement) {
  scrollTo(el.getBoundingClientRect().top + window.scrollY);
}

/** Called by the 3D scene when the model is on screen. */
export function markReady() {
  if (film.ready) return;
  film.ready = true;
  document.documentElement.classList.add('is-ready');
}

// Handy while tuning the film in development: `__film.go(3.5)` in the console jumps to that
// moment and lets the clock settle, even in a tab whose animation frames are throttled.
if (import.meta.env.DEV) {
  (window as unknown as Record<string, unknown>).__film = {
    state: film,
    go(t: number, seconds = 3) {
      measure();
      window.scrollTo(0, filmTop + clamp(t / FILM_LEN) * filmScroll);
      for (let i = 0; i < seconds * 60; i++) advance(1 / 60);
      return film.t;
    },
    run(seconds = 1) {
      measure();
      for (let i = 0; i < seconds * 60; i++) advance(1 / 60);
      return film.t;
    },
  };
}
