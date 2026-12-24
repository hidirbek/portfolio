import { useContent } from '../i18n';

export function Footer() {
  const c = useContent();
  return (
    <footer className="foot">
      <p>{c.footer.rights}</p>
      <p>{c.footer.colophon}</p>
    </footer>
  );
}
