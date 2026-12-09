// Ekstraksi teks dokumen sumber (PDF via poppler `pdftotext`, HTML via pembersihan tag)
// untuk mencocokkan kutipan dengan isi dokumen. Hanya dipakai skrip pemeriksa, tidak ikut build situs.
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync, mkdirSync, writeFileSync, statSync } from 'node:fs';
import { join, basename } from 'node:path';

const CACHE = join(process.cwd(), 'node_modules', '.cache', 'teks-sumber');

/** Normalisasi agresif: huruf kecil, sambung pemenggalan kata, hapus tanda baca & spasi ganda. */
export function normalisasi(s) {
  return s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[­​]/g, '')
    .replace(/[-‐‑–]\s*\n\s*/g, '')      // pemenggalan di akhir baris
    .replace(/[-‐‑]/g, '')                 // tanda hubung dihapus di kedua sisi (bintik-bintik = bintikbintik)
    .replace(/[“”"'‘’`]/g, '')
    .replace(/[^\p{L}\p{N}%]+/gu, ' ')    // semua tanda baca & spasi → satu spasi
    .trim();
}

function pdftotext(berkas, mode) {
  const args = mode === 'layout' ? ['-layout'] : [];
  return execFileSync('pdftotext', [...args, '-enc', 'UTF-8', berkas, '-'], { maxBuffer: 1 << 28 }).toString('utf8');
}

function htmlKeTeks(berkas) {
  const s = readFileSync(berkas, 'utf8')
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .replace(/<[^>]+>/g, ' ');
  return s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'");
}

/**
 * Mengembalikan daftar halaman: [{ nomorPdf, teks, norm }] untuk dua mode ekstraksi PDF
 * (urutan baca & tata letak) supaya kutipan dari dokumen berkolom tetap bisa ditemukan.
 */
export function halamanDokumen(berkas) {
  if (!existsSync(berkas)) throw new Error(`Berkas sumber tidak ada: ${berkas}`);
  mkdirSync(CACHE, { recursive: true });
  const kunci = join(CACHE, `${basename(berkas)}.${statSync(berkas).size}.json`);
  if (existsSync(kunci)) return JSON.parse(readFileSync(kunci, 'utf8'));

  let hasil;
  if (/\.html?$/i.test(berkas)) {
    const t = htmlKeTeks(berkas);
    hasil = [{ nomorPdf: null, mode: 'html', teks: t, norm: normalisasi(t) }];
  } else {
    hasil = [];
    for (const mode of ['baca', 'layout']) {
      pdftotext(berkas, mode).split('\f').forEach((teks, i) => {
        if (teks.trim()) hasil.push({ nomorPdf: i + 1, mode, teks, norm: normalisasi(teks) });
      });
    }
  }
  writeFileSync(kunci, JSON.stringify(hasil));
  return hasil;
}

/** Mencari kutipan; mengembalikan nomor halaman PDF yang memuatnya (unik, terurut). */
export function cariKutipan(berkas, kutipan) {
  const k = normalisasi(kutipan);
  if (!k) return [];
  const hal = halamanDokumen(berkas);
  const ketemu = new Set();
  for (const h of hal) if (h.norm.includes(k)) ketemu.add(h.nomorPdf ?? 0);
  // Kutipan yang melintasi batas halaman: coba gabungan dua halaman berurutan.
  if (ketemu.size === 0) {
    const baca = hal.filter((h) => h.mode === 'baca');
    for (let i = 0; i + 1 < baca.length; i++) {
      if ((baca[i].norm + ' ' + baca[i + 1].norm).includes(k)) ketemu.add(baca[i].nomorPdf);
    }
  }
  return [...ketemu].sort((a, b) => a - b);
}
