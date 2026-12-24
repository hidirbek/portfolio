import type { Content, Lang } from './types';
import { en } from './en';
import { uz } from './uz';
import { ru } from './ru';

export * from './types';

export const CONTENT: Record<Lang, Content> = { en, uz, ru };

export const LANGS: readonly { id: Lang; label: string; name: string }[] = [
  { id: 'en', label: 'EN', name: 'English' },
  { id: 'uz', label: 'UZ', name: 'O‘zbekcha' },
  { id: 'ru', label: 'RU', name: 'Русский' },
];
