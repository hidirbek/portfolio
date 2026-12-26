import { useId, useState, type FormEvent } from 'react';
import { PROFILE } from '../content';
import { useLang } from '../i18n';

type Field = 'name' | 'contact' | 'message';
type Status = 'idle' | 'sending' | 'sent';
type Failure = 'rate' | 'save' | 'network' | null;

/** Same rules as the server (server/api.js), so most mistakes are caught before sending. */
function check(values: Record<Field, string>): Partial<Record<Field, true>> {
  const errors: Partial<Record<Field, true>> = {};
  if (values.name.trim().length < 2) errors.name = true;
  if (values.contact.trim().length < 3) errors.contact = true;
  if (values.message.trim().length < 10) errors.message = true;
  return errors;
}

export function Contact() {
  const { c, lang } = useLang();
  const f = c.contact.form;
  const id = useId();
  const [values, setValues] = useState<Record<Field, string>>({ name: '', contact: '', message: '' });
  const [trap, setTrap] = useState('');
  const [errors, setErrors] = useState<Partial<Record<Field, true>>>({});
  const [status, setStatus] = useState<Status>('idle');
  const [failure, setFailure] = useState<Failure>(null);

  const set = (k: Field) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [k]: e.target.value }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }));
  };

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === 'sending') return;
    const found = check(values);
    setErrors(found);
    setFailure(null);
    const first = (['name', 'contact', 'message'] as Field[]).find((k) => found[k]);
    if (first) {
      document.getElementById(`${id}-${first}`)?.focus();
      return;
    }
    setStatus('sending');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...values, website: trap, lang }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        errors?: Partial<Record<Field, string>>;
      } | null;
      if (res.ok && data?.ok) {
        setStatus('sent');
        setValues({ name: '', contact: '', message: '' });
        return;
      }
      if (data?.error === 'invalid' && data.errors) {
        setErrors({
          name: data.errors.name ? true : undefined,
          contact: data.errors.contact ? true : undefined,
          message: data.errors.message ? true : undefined,
        });
      } else {
        setFailure(res.status === 429 ? 'rate' : 'save');
      }
      setStatus('idle');
    } catch {
      setFailure('network');
      setStatus('idle');
    }
  }

  const field = (k: Field, label: string, error: string, long = false) => {
    const inputId = `${id}-${k}`;
    const errId = `${inputId}-err`;
    const shared = {
      id: inputId,
      name: k,
      // Metrica's form analytics sends what is typed into a form. This class, which is
      // Metrica's own, keeps the text out of it.
      className: 'ym-disable-keys',
      value: values[k],
      onChange: set(k),
      'aria-invalid': errors[k] ? true : undefined,
      'aria-describedby': errors[k] ? errId : undefined,
      required: true,
    } as const;
    return (
      <div className={`field${errors[k] ? ' has-error' : ''}`}>
        <label htmlFor={inputId}>{label}</label>
        {long ? (
          <textarea {...shared} rows={4} maxLength={4000} />
        ) : (
          <input
            {...shared}
            type="text"
            maxLength={k === 'name' ? 80 : 120}
            autoComplete={k === 'name' ? 'name' : 'off'}
            autoCapitalize={k === 'contact' ? 'none' : undefined}
            spellCheck={k === 'contact' ? false : undefined}
          />
        )}
        {errors[k] && (
          <p className="field__error" id={errId}>
            {error}
          </p>
        )}
      </div>
    );
  };

  return (
    <section className="doc contact" id="contact" aria-labelledby="contact-title">
      <div className="contact__main">
        <h2 className="doc__title contact__title" id="contact-title">
          {c.contact.title.map((line) => (
            <span key={line}>{line} </span>
          ))}
        </h2>
        <p className="contact__body">{c.contact.body}</p>

        <ul className="links">
          <li>
            <span>{c.contact.links.email}</span>
            <a href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a>
          </li>
          <li>
            <span>{c.contact.links.telegram}</span>
            <a href={PROFILE.telegram} target="_blank" rel="noreferrer">
              {PROFILE.telegramHandle}
            </a>
          </li>
          <li>
            <span>{c.contact.links.github}</span>
            <a href={PROFILE.github} target="_blank" rel="noreferrer">
              {PROFILE.githubHandle}
            </a>
          </li>
          <li>
            <span>CV</span>
            <a href={PROFILE.cv} download>
              {c.contact.links.cv}
            </a>
          </li>
        </ul>

        {status === 'sent' ? (
          <div className="sent" role="status">
            <p>{f.sent}</p>
            <button type="button" className="btn btn--ghost" onClick={() => setStatus('idle')}>
              {f.again}
            </button>
          </div>
        ) : (
          <form className="form" onSubmit={submit} noValidate>
            <div className="form__pair">
              {field('name', f.name, f.errors.name)}
              {field('contact', f.contact, f.errors.contact)}
            </div>
            {field('message', f.message, f.errors.message, true)}
            {/* Honeypot: people never see or reach this field. */}
            <div className="form__trap" aria-hidden="true">
              <label htmlFor={`${id}-website`}>Website</label>
              <input
                id={`${id}-website`}
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={trap}
                onChange={(e) => setTrap(e.target.value)}
              />
            </div>
            <div className="form__foot">
              <button type="submit" className="btn" disabled={status === 'sending'}>
                {status === 'sending' ? f.sending : f.send}
              </button>
              <p className="form__fail" role="alert">
                {failure ? f.errors[failure] : ''}
              </p>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
