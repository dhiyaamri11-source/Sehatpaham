// Server statis kecil untuk menyajikan dist/ saat tes e2e (tanpa dependensi).
// Pemakaian: node scripts/sajikan.mjs [port] [basePath]
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';

const port = Number(process.argv[2] ?? 4329);
const base = (process.argv[3] ?? '/').replace(/\/?$/, '/');
const DIST = new URL('../dist/', import.meta.url).pathname;
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain',
};

createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
  if (!path.startsWith(base)) return kirim404(res);
  path = normalize('/' + path.slice(base.length)).replace(/^(\.\.[/\\])+/, '');
  let berkas = join(DIST, path);
  try {
    const s = await stat(berkas);
    if (s.isDirectory()) {
      if (!req.url.split('?')[0].endsWith('/')) { res.writeHead(301, { Location: req.url.replace(/(\?|$)/, '/$1') }); return res.end(); }
      berkas = join(berkas, 'index.html');
    }
    let isi = await readFile(berkas);
    // Khusus tes: cookie "uji-sw=<x>" membuat sw.js tampak berubah → memicu alur "versi baru tersedia".
    const uji = /(?:^|;\s*)uji-sw=([\w-]+)/.exec(req.headers.cookie ?? '');
    if (uji && path.endsWith('/sw.js')) isi = Buffer.concat([isi, Buffer.from(`\n// uji ${uji[1]}\n`)]);
    res.writeHead(200, { 'Content-Type': MIME[extname(berkas)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(isi);
  } catch {
    kirim404(res);
  }
}).listen(port, () => console.log(`Menyajikan dist/ di http://localhost:${port}${base}`));

async function kirim404(res) {
  const isi = await readFile(join(DIST, '404.html')).catch(() => 'Tidak ditemukan');
  res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(isi);
}
