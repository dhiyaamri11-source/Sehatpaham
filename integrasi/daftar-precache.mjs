// Fungsi murni untuk menyusun daftar berkas yang disimpan service worker (dites di tests/unit/precache.test.ts).
import { createHash } from 'node:crypto';

/** Berkas yang tidak perlu disimpan untuk offline. */
export const DIKECUALIKAN = [/^sw\.js$/, /^404\.html$/, /(^|\/)\./, /\.map$/];

/**
 * Mengubah path relatif di dist/ menjadi URL yang diminta peramban.
 * "index.html" → base, "topik/x/index.html" → base + "topik/x/".
 */
export function keUrl(relatif, base) {
  const b = base.endsWith('/') ? base : base + '/';
  const p = relatif.split('\\').join('/');
  if (p === 'index.html') return b;
  if (p.endsWith('/index.html')) return b + p.slice(0, -'index.html'.length);
  return b + p;
}

/** @param {{path: string, isi: Buffer | string}[]} berkas  @param {string} base */
export function susunPrecache(berkas, base) {
  const terpilih = berkas
    .filter((f) => !DIKECUALIKAN.some((r) => r.test(f.path.split('\\').join('/'))))
    .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  const hash = createHash('sha256');
  for (const f of terpilih) hash.update(f.path).update('\0').update(f.isi).update('\0');
  return {
    versi: hash.digest('hex').slice(0, 12),
    url: terpilih.map((f) => keUrl(f.path, base)),
    byte: terpilih.reduce((n, f) => n + Buffer.byteLength(f.isi), 0),
  };
}
