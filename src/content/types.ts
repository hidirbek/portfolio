import type { ChapterId } from '../film/timeline';

export type Lang = 'en' | 'uz' | 'ru';

export interface Fact {
  k: string;
  v: string;
}

export interface WorkItem {
  name: string;
  what: string;
  stack: string;
  when?: string;
  href?: string;
  hrefLabel?: string;
}

export interface PathItem {
  when: string;
  role: string;
  org: string;
  note?: string;
}

export type HardwareTag = 'esp' | 'mic1' | 'mic2' | 'sd' | 'usb' | 'battery' | 'card' | 'button';
export type WmsTag = 'receiving' | 'gate' | 'racks' | 'dispatch';
export type UsvTag = 'lidar' | 'camera' | 'lora' | 'fc' | 'jetson';

export interface Content {
  meta: { title: string; description: string };
  bar: { work: string; path: string; contact: string; cv: string; language: string; home: string };
  hud: { play: string; chapters: Record<ChapterId, string>; label: string };
  card: { first: string; last: string; role: string };
  hero: { h1: string; thesis: string[]; lede: string; hint: string };
  about: { lines: string[]; hint: string };
  badge: { title: string; kind: string; body: string; note: string };
  hardware: { title: string; body: string; tags: Record<HardwareTag, string> };
  firmware: { title: string; body: string; steps: { name: string; detail: string }[]; tail: string };
  retail: { title: string; body: string };
  wms: { beats: { title: string; body: string }[]; facts: Fact[]; stack: string; tags: Record<WmsTag, string> };
  shop: { title: string; url: string; body: string; stack: string };
  money: { items: { title: string; body: string }[] };
  loyalty: {
    title: string;
    kind: string;
    body: string;
    facts: Fact[];
    ui: { card: string; balance: string; amount: string; show: string };
    chips: string[];
  };
  usv: { beats: { title: string; body: string }[]; note: string; stack: string; tags: Record<UsvTag, string> };
  outro: { title: string; body: string };
  more: { title: string; groups: { title: string; items: WorkItem[] }[] };
  path: {
    title: string;
    workTitle: string;
    work: PathItem[];
    eduTitle: string;
    edu: PathItem[];
    coursesTitle: string;
    courses: PathItem[];
    langsTitle: string;
    langs: Fact[];
  };
  skills: { title: string; groups: { name: string; items: string }[] };
  contact: {
    title: string[];
    body: string;
    links: { email: string; telegram: string; github: string; cv: string };
    form: {
      name: string;
      contact: string;
      message: string;
      send: string;
      sending: string;
      sent: string;
      again: string;
      errors: {
        name: string;
        contact: string;
        message: string;
        rate: string;
        save: string;
        network: string;
      };
    };
  };
  footer: {
    rights: string;
    colophon: string;
    /** Shown only when the site has a visit counter: says so, and links to Yandex's page on opting out. */
    stats: { text: string; link: string; href: string };
  };
}

/** Facts that do not change with the language. */
export const PROFILE = {
  email: 'khidirbek049@gmail.com',
  telegram: 'https://t.me/Khidirbek',
  telegramHandle: '@khidirbek',
  github: 'https://github.com/hidirbek',
  githubHandle: 'hidirbek',
  cv: '/cv/Khidirbek_Oktyabrov_CV.pdf',
  photo: '/img/khidirbek.jpg',
};
