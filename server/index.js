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
// Behind a web server (Caddy, nginx, a hosting panel) set TRUST_PROXY=1 so the rate limit
// sees the visitor's address.
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY) || 1);

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  next();
});

const indexHtml = readFileSync(path.join(dist, 'index.html'), 'utf8');

// One address for the site. It is written once, in the page's canonical link; a request for
// www.<that host> is answered with a redirect to it. The target never comes from the request.
let site = null;
try {
  site = new URL(indexHtml.match(/<link[^>]+rel="canonical"[^>]*href="([^"]+)"/i)?.[1] ?? '');
} catch {
  // no canonical link in the page: no redirect
}
if (site) {
  app.use((req, res, next) => {
    if (req.hostname !== `www.${site.hostname}`) return next();
    res.redirect(301, `${site.origin}${req.originalUrl}`);
  });
}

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

app.get(/.*/, (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.type('html').send(indexHtml);
});

// A hosting panel may pick the port (or a socket) itself, whatever is asked for here.
const port = Number(process.env.PORT) || 3000;
const server = app.listen(port, () => {
  const at = server.address();
  console.log(at && typeof at === 'object' ? `Portfolio is running at http://localhost:${at.port}` : 'Portfolio is running');
});
