// Pemakaian: node scripts/cari-kutipan.mjs sumber/<berkas> "kutipan persis"
// Mencetak halaman PDF tempat kutipan ditemukan, beserta penanda halaman tercetak di sekitarnya.
import { cariKutipan, halamanDokumen } from './lib/teks-sumber.mjs';

const [berkas, ...sisa] = process.argv.slice(2);
const kutipan = sisa.join(' ');
if (!berkas || !kutipan) {
  console.error('Pemakaian: node scripts/cari-kutipan.mjs <berkas> "<kutipan>"');
  process.exit(2);
}
const hal = cariKutipan(berkas, kutipan);
if (hal.length === 0) {
  console.log('TIDAK DITEMUKAN');
  process.exit(1);
}
for (const n of hal) {
  const p = halamanDokumen(berkas).find((h) => h.nomorPdf === n && h.mode === 'baca');
  const penanda = p ? [...p.teks.matchAll(/^\s*-\s?(\d+)\s?-\s*$|^\s*(\d{1,3})\s*$/gm)].map((m) => m[1] ?? m[2]).slice(0, 6) : [];
  console.log(`halamanPdf=${n || '(html)'}  penanda-halaman-tercetak=[${penanda.join(', ')}]`);
}
