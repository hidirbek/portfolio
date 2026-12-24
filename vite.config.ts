import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import express from 'express';
import { createApi } from './server/api.js';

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
  plugins: [react(), api()],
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
