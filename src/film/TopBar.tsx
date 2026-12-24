import type { MouseEvent } from 'react';
import { LANGS, PROFILE } from '../content';
import { useLang } from '../i18n';
import { scrollToEl, seek } from './clock';

export function TopBar() {
  const { lang, setLang, c } = useLang();

  const go = (id: string) => (e: MouseEvent) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    scrollToEl(el);
    history.replaceState(null, '', `#${id}`);
  };

  const home = (e: MouseEvent) => {
    e.preventDefault();
    seek(0);
    history.replaceState(null, '', location.pathname);
  };

  return (
    <header className="bar">
      <a className="bar__name" href="#top" onClick={home} aria-label={c.bar.home}>
        {c.card.first} {c.card.last}
      </a>
      <nav className="bar__nav">
        <a href="#work" onClick={go('work')}>
          {c.bar.work}
        </a>
        <a href="#path" onClick={go('path')}>
          {c.bar.path}
        </a>
        <a href="#contact" onClick={go('contact')}>
          {c.bar.contact}
        </a>
        <a className="bar__cv" href={PROFILE.cv} download>
          {c.bar.cv}
        </a>
      </nav>
      <div className="bar__lang" role="group" aria-label={c.bar.language}>
        {LANGS.map((l) => (
          <button
            type="button"
            key={l.id}
            lang={l.id}
            title={l.name}
            aria-pressed={lang === l.id}
            onClick={() => setLang(l.id)}
          >
            {l.label}
          </button>
        ))}
      </div>
    </header>
  );
}
