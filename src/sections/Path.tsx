import type { PathItem } from '../content';
import { useContent } from '../i18n';

function Rows({ items }: { items: PathItem[] }) {
  return (
    <ol className="rows">
      {items.map((it) => (
        <li className="rows__row" key={`${it.when}${it.org}`}>
          <span className="rows__when">{it.when}</span>
          <span className="rows__what">
            <strong>{it.role}</strong>
            <span className="rows__org">{it.org}</span>
            {it.note && <span className="rows__note">{it.note}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Work, education and tools, as in the CV. */
export function Path() {
  const c = useContent();
  return (
    <section className="doc" id="path" aria-labelledby="path-title">
      <h2 className="doc__title" id="path-title">
        {c.path.title}
      </h2>
      <div className="path">
        <div className="path__main">
          <h3 className="index__title">{c.path.workTitle}</h3>
          <Rows items={c.path.work} />
        </div>
        <div className="path__side">
          <h3 className="index__title">{c.path.eduTitle}</h3>
          <Rows items={c.path.edu} />
          <h3 className="index__title">{c.path.coursesTitle}</h3>
          <Rows items={c.path.courses} />
          <h3 className="index__title">{c.path.langsTitle}</h3>
          <dl className="pairs">
            {c.path.langs.map((l) => (
              <div key={l.k}>
                <dt>{l.k}</dt>
                <dd>{l.v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <h3 className="doc__sub">{c.skills.title}</h3>
      <dl className="tools">
        {c.skills.groups.map((g) => (
          <div key={g.name}>
            <dt>{g.name}</dt>
            <dd>{g.items}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
