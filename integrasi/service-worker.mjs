// Integrasi Astro: setelah build, membuat dist/sw.js yang menyimpan SEMUA berkas situs untuk offline.
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { susunPrecache } from './daftar-precache.mjs';

async function semuaBerkas(dir) {
  const hasil = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) hasil.push(...(await semuaBerkas(p)));
    else hasil.push(p);
  }
  return hasil;
}

export default function serviceWorker() {
  let base = '/';
  return {
    name: 'sehatpaham-service-worker',
    hooks: {
      'astro:config:done': ({ config }) => {
        base = config.base.endsWith('/') ? config.base : config.base + '/';
      },
      'astro:build:done': async ({ dir, logger }) => {
        const akar = fileURLToPath(dir);
        const berkas = await Promise.all(
          (await semuaBerkas(akar)).map(async (p) => ({ path: relative(akar, p), isi: await readFile(p) })),
        );
        const { versi, url, byte } = susunPrecache(berkas, base);
        const templat = await readFile(new URL('./sw-templat.js', import.meta.url), 'utf8');
        const sw = templat
          .replace("'__VERSI__'", JSON.stringify(versi))
          .replace("'__BASE__'", JSON.stringify(base))
          .replace('__BERKAS__', JSON.stringify(url));
        await writeFile(join(akar, 'sw.js'), sw);
        logger.info(`sw.js versi ${versi}: ${url.length} berkas, ${(byte / 1024).toFixed(0)} KB disimpan untuk offline`);
      },
    },
  };
}
