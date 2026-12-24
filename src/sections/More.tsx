import { useContent } from '../i18n';

/** Everything that did not get a scene in the film: an index, not a gallery. */
export function More() {
  const c = useContent();
  return (
    <section className="doc" id="work" aria-labelledby="work-title">
      <h2 className="doc__title" id="work-title">
        {c.more.title}
      </h2>
      {c.more.groups.map((g) => (
        <div className="index" key={g.title}>
          <h3 className="index__title">{g.title}</h3>
          <ul className="index__list">
            {g.items.map((it) => (
              <li className="index__row" key={it.name}>
                <h4 className="index__name">{it.name}</h4>
                <p className="index__what">
                  {it.what}
                  {it.href && (
                    <>
                      {' '}
                      <a href={it.href} target="_blank" rel="noreferrer">
                        {it.hrefLabel ?? it.href}
                      </a>
                    </>
                  )}
                </p>
                <p className="index__meta">
                  <span>{it.stack}</span>
                  {it.when && <span className="index__when">{it.when}</span>}
                </p>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
