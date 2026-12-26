/**
 * Yandex Metrica, the visit counter. Its code is written into the page by vite.config.ts,
 * where the counter number is set; with no number there is no counter and nothing here runs.
 */
declare const __METRIKA_ID__: number;

declare global {
  interface Window {
    /** Defined by the counter code in the page, only where visits are counted. */
    ym?: (id: number, method: string, ...args: unknown[]) => void;
  }
}

export const METRIKA_ID = __METRIKA_ID__;

/**
 * Adds a fact about the current visit. Metrica lists these under
 * "Отчеты → Содержание → Параметры визитов"; a name sent with several values shows them all.
 */
export function visitParam(name: string, value: string) {
  if (METRIKA_ID && typeof window.ym === 'function') window.ym(METRIKA_ID, 'params', { [name]: value });
}
