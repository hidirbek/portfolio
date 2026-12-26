import { useContent } from '../i18n';
import { METRIKA_ID } from '../metrika';

export function Footer() {
  const c = useContent();
  return (
    <footer className="foot">
      <p>{c.footer.rights}</p>
      <p>{c.footer.colophon}</p>
      {/* Yandex Metrica's terms ask that visitors be told they are counted and how to opt out. */}
      {METRIKA_ID > 0 && (
        <p className="foot__stats">
          {c.footer.stats.text}{' '}
          <a href={c.footer.stats.href} target="_blank" rel="noreferrer">
            {c.footer.stats.link}
          </a>
        </p>
      )}
    </footer>
  );
}
