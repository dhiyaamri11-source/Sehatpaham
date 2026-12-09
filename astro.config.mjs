// @ts-check
import { defineConfig } from 'astro/config';
import serviceWorker from './integrasi/service-worker.mjs';

// Untuk GitHub Pages proyek (https://<user>.github.io/<repo>/), set saat build:
//   SITE_URL=https://<user>.github.io  BASE_PATH=/<repo>
// Untuk Vercel atau domain sendiri, biarkan BASE_PATH kosong.
const site = process.env.SITE_URL || 'https://example.org';
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  site,
  base,
  output: 'static',
  trailingSlash: 'always',
  build: {
    format: 'directory',
    inlineStylesheets: 'auto',
  },
  // Tanpa prefetch & tanpa integrasi UI-framework: JS klien seminimal mungkin.
  prefetch: false,
  integrations: [serviceWorker()],
});
