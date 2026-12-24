import express from 'express';
import compression from 'compression';
import path from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createApi } from './api.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

// Optional .env next to package.json (PORT, TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, TRUST_PROXY).
try {
  process.loadEnvFile(path.join(root, '.env'));
} catch {
  // no .env file: defaults are used
}

if (!existsSync(path.join(dist, 'index.html'))) {
  console.error('dist/index.html was not found. Run "npm run build" first.');
  process.exit(1);
}

const app = express();
app.disable('x-powered-by');
// Behind Caddy or nginx set TRUST_PROXY=1 so the rate limit sees the visitor's address.
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY) || 1);

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  next();
});

// One address for the site: www.example.com answers with a redirect to example.com.
app.use((req, res, next) => {
  const host = req.hostname ?? '';
  if (!/^www\.[a-z0-9.-]+$/i.test(host)) return next();
  res.redirect(301, `https://${host.slice(4)}${req.originalUrl}`);
});

app.use('/api', createApi());
app.use(compression());
app.use(
  express.static(dist, {
    index: false,
    setHeaders(res, file) {
      // Vite puts content hashes into /assets file names, so they can be cached for good.
      const hashed = file.includes(`${path.sep}assets${path.sep}`);
      res.setHeader('Cache-Control', hashed ? 'public, max-age=31536000, immutable' : 'public, max-age=3600');
    },
  }),
);

const indexHtml = readFileSync(path.join(dist, 'index.html'), 'utf8');
app.get(/.*/, (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.type('html').send(indexHtml);
});

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => {
  console.log(`Portfolio is running at http://localhost:${port}`);
});
