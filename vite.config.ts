import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import express from 'express';
import { createApi } from './server/api.js';

/**
 * The site's counter number in Yandex Metrica, as shown on Metrica's "Мои счетчики" page.
 * 0 builds the site without a counter. The number is not a secret: every page that is counted
 * carries it in its source.
 */
const METRIKA_ID = 115856836;

/** Writes Yandex Metrica's counter code into the page when a counter number is set. */
function metrika(id: number): Plugin {
  return {
    name: 'portfolio-metrika',
    transformIndexHtml(html) {
      if (!id) return;
      const canonical = html.match(/<link[^>]+rel="canonical"[^>]*href="([^"]+)"/i)?.[1];
      if (!canonical) throw new Error('index.html has no canonical link: the counter needs the address of the site.');
      // Visits are counted on the site's own address only, so a copy opened on localhost adds none,
      // and not in a browser that a program drives or that has no window (it says so itself):
      // that is how the page is checked after a change, and how most robots arrive.
      const host = JSON.stringify(new URL(canonical).hostname);
      // Inside the braces: the code Metrica gives for the counter, without two of its options that
      // this site has no use for: "webvisor" (Session Replay, see README.md) and "ecommerce".
      const code = `
      if (location.hostname === ${host} && !navigator.webdriver && !/Headless/.test(navigator.userAgent)) {
        (function(m,e,t,r,i,k,a){
          m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
          m[i].l=1*new Date();
          for (var j = 0; j < document.scripts.length; j++) {if (document.scripts[j].src === r) { return; }}
          k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)
        })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js?id=${id}', 'ym');
        ym(${id}, 'init', { ssr: true, clickmap: true, referrer: document.referrer, url: location.href, accurateTrackBounce: true, trackLinks: true });
      }
    `;
      const pixel = `<div><img src="https://mc.yandex.ru/watch/${id}" style="position:absolute; left:-9999px;" alt="" /></div>`;
      return [
        { tag: 'script', children: code, injectTo: 'head' },
        // Counts a visitor whose browser runs no scripts.
        { tag: 'noscript', children: pixel, injectTo: 'body-prepend' },
      ];
    },
  };
}

/** In dev the Node API runs inside the Vite server, so `npm run dev` is the only command needed. */
function api(): Plugin {
  return {
    name: 'portfolio-api',
    configureServer(server) {
      const app = express();
      app.use('/api', createApi());
      server.middlewares.use(app);
    },
  };
}

export default defineConfig({
  plugins: [react(), api(), metrika(METRIKA_ID)],
  // The page's own code reads the number as __METRIKA_ID__ (src/metrika.ts).
  define: { __METRIKA_ID__: JSON.stringify(METRIKA_ID) },
  // The project folder also holds a downloads folder with unrelated .html files: keep Vite out of it.
  optimizeDeps: { entries: ['index.html'] },
  server: {
    port: 5173,
    watch: { ignored: ['**/Загрузки/**', '**/data/**', '**/dist/**', '**/deploy/**'] },
    // The dev server hands out any file under the project folder by default.
    // The downloads folder and the saved contact messages are not part of the site: refuse them.
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/Загрузки/**', 'messages.jsonl'] },
  },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1400,
  },
});
