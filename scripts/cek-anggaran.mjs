// Pengecek anggaran ukuran: berapa KB (gzip) yang diunduh setiap halaman, plus total untuk offline.
// Gagal (exit 1) bila melewati anggaran. Pemakaian: node scripts/cek-anggaran.mjs  (setelah build)
import { readFile, readdir } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';

export const ANGGARAN = {
  halamanKB: 40, // HTML + CSS + JS satu halaman (gzip)
  jsHalamanKB: 12, // JS satu halaman (gzip), termasuk skrip sebaris
  totalOfflineKB: 1024, // semua berkas yang disimpan service worker (gzip)
};

const DIST = new URL('../dist/', import.meta.url).pathname;
const gz = (b) => gzipSync(b, { level: 9 }).length;
const kb = (n) => (n / 1024).toFixed(1);

async function semua(dir) {
  const hasil = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    hasil.push(...(e.isDirectory() ? await semua(p) : [p]));
  }
  return hasil;
}

const berkas = await semua(DIST).catch(() => {
  console.error('dist/ tidak ada. Jalankan build dulu.');
  process.exit(1);
});
const html = berkas.filter((f) => f.endsWith('.html'));
const cacheGz = new Map();
async function ukuranAset(url) {
  // URL absolut dengan base path → cari berkas yang path-nya diakhiri bagian setelah base.
  const bersih = url.split(/[?#]/)[0];
  const cocok = berkas.find((f) => bersih.endsWith('/' + relative(DIST, f)));
  if (!cocok) return 0;
  if (!cacheGz.has(cocok)) cacheGz.set(cocok, gz(await readFile(cocok)));
  return cacheGz.get(cocok);
}

const galat = [];
const baris = [];
for (const f of html) {
  const isi = await readFile(f, 'utf8');
  const ukHtml = gz(isi);
  let js = 0;
  let css = 0;
  for (const m of isi.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)) js += await ukuranAset(m[1]);
  for (const m of isi.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"|<link\b[^>]*href="([^"]+)"[^>]*rel="stylesheet"/g)) css += await ukuranAset(m[1] ?? m[2]);
  // Skrip sebaris (selain JSON data) dihitung sebagai JS.
  const sebaris = [...isi.matchAll(/<script\b(?![^>]*application\/json)(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n');
  js += sebaris ? gz(sebaris) : 0;
  const total = ukHtml + js + css;
  const nama = '/' + relative(DIST, f).replace(/index\.html$/, '');
  baris.push({ nama, html: ukHtml, css, js, total });
  if (total / 1024 > ANGGARAN.halamanKB) galat.push(`${nama}: ${kb(total)} KB > ${ANGGARAN.halamanKB} KB per halaman`);
  if (js / 1024 > ANGGARAN.jsHalamanKB) galat.push(`${nama}: JS ${kb(js)} KB > ${ANGGARAN.jsHalamanKB} KB`);
}

let offline = 0;
for (const f of berkas) {
  const r = relative(DIST, f);
  if (r === 'sw.js' || r === '404.html') continue;
  offline += cacheGz.get(f) ?? gz(await readFile(f));
}
const sw = berkas.find((f) => relative(DIST, f) === 'sw.js');
if (offline / 1024 > ANGGARAN.totalOfflineKB) galat.push(`total offline ${kb(offline)} KB > ${ANGGARAN.totalOfflineKB} KB`);

baris.sort((a, b) => b.total - a.total);
console.log('Ukuran per halaman (gzip, KB) — terbesar dulu:');
console.log('  halaman'.padEnd(42) + 'HTML'.padStart(7) + 'CSS'.padStart(7) + 'JS'.padStart(7) + 'Total'.padStart(8));
for (const b of baris.slice(0, 12)) {
  console.log('  ' + b.nama.padEnd(40) + kb(b.html).padStart(7) + kb(b.css).padStart(7) + kb(b.js).padStart(7) + kb(b.total).padStart(8));
}
if (baris.length > 12) console.log(`  … ${baris.length - 12} halaman lain lebih kecil`);
console.log(`Total disimpan untuk offline: ${kb(offline)} KB gzip (${berkas.length - (sw ? 2 : 1)} berkas). sw.js: ${sw ? kb(gz(await readFile(sw))) : '–'} KB`);
console.log(`Anggaran: ≤ ${ANGGARAN.halamanKB} KB/halaman, JS ≤ ${ANGGARAN.jsHalamanKB} KB/halaman, offline ≤ ${ANGGARAN.totalOfflineKB} KB`);

if (galat.length) {
  console.error('✗ Melewati anggaran:\n  • ' + galat.join('\n  • '));
  process.exit(1);
}
console.log('✓ Semua halaman dalam anggaran.');
