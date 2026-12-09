// Membuat ikon PNG aplikasi dari desain SVG (sekali jalan; hasil di-commit ke public/icons).
// Pemakaian: node scripts/buat-ikon.mjs
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const HATI = 'M16 23s-7-4.3-7-9.2A3.9 3.9 0 0 1 16 11.6a3.9 3.9 0 0 1 7 2.2C23 18.7 16 23 16 23z';
const biasa = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#0b6b63"/><path d="${HATI}" fill="#fff"/></svg>`;
// Maskable: latar penuh, hati di dalam zona aman (lingkaran 80%).
const maskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#0b6b63"/><g transform="translate(16 17) scale(0.75) translate(-16 -17)"><path d="${HATI}" fill="#fff"/></g></svg>`;

const KELUARAN = [
  ['ikon-192.png', 192, biasa],
  ['ikon-512.png', 512, biasa],
  ['ikon-maskable-512.png', 512, maskable],
  ['apple-touch-icon.png', 180, maskable],
];

await mkdir('public/icons', { recursive: true });
const b = await chromium.launch();
const p = await b.newPage();
for (const [nama, ukuran, svg] of KELUARAN) {
  await p.setViewportSize({ width: ukuran, height: ukuran });
  await p.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${ukuran}px;height:${ukuran}px}</style>${svg}`);
  await p.screenshot({ path: `public/icons/${nama}`, omitBackground: true });
  console.log('✓', nama);
}
await b.close();
