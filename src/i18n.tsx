import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { CONTENT, type Content, type Lang } from './content';
import { visitParam } from './metrika';

const KEY = 'portfolio.lang';

function isLang(x: unknown): x is Lang {
  return x === 'en' || x === 'uz' || x === 'ru';
}

/** Saved choice first, then the browser's languages, then English. */
function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(KEY);
    if (isLang(saved)) return saved;
  } catch {
    /* storage can be blocked; fall through */
  }
  const prefs = typeof navigator !== 'undefined' ? (navigator.languages ?? [navigator.language]) : [];
  for (const p of prefs) {
    const code = p.toLowerCase().slice(0, 2);
    if (isLang(code)) return code;
  }
  return 'en';
}

interface LangValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  c: Content;
}

const LangCtx = createContext<LangValue>({ lang: 'en', setLang: () => {}, c: CONTENT.en });

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(KEY, l);
    } catch {
      /* not saved, still switched */
    }
  }, []);

  const c = CONTENT[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = c.meta.title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', c.meta.description);
    visitParam('language', lang);
  }, [lang, c]);

  const value = useMemo(() => ({ lang, setLang, c }), [lang, setLang, c]);
  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>;
}

export function useLang() {
  return useContext(LangCtx);
}

export function useContent() {
  return useContext(LangCtx).c;
}
