import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type ViteDevServer } from 'vite';

const api = 'http://localhost:4000';
// "/my-plan" is a page of the site; "/my-plan/<id>" is the tracker, which has its own entry page.
const trackerPage = {
  name: 'tracker-page',
  configureServer(server: ViteDevServer) {
    server.middlewares.use((req, _res, next) => { if (/^\/my-plan\/[^/?]+/.test(req.url ?? '')) req.url = '/tracker.html'; next(); });
  },
};

export default defineConfig({
  plugins: [react(), trackerPage],
  resolve: { alias: { '@shared': path.resolve(import.meta.dirname, '../backend/src/shared') } },
  build: { rollupOptions: { input: { main: path.resolve(import.meta.dirname, 'index.html'), tracker: path.resolve(import.meta.dirname, 'tracker.html') } } },
  server: { port: 3000, strictPort: true, proxy: { '/api': api } },
});
