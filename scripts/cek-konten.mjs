#!/usr/bin/env node
// Pemeriksa konten di luar build (butuh `pdftotext` dari poppler-utils).
//
//   npm run cek-konten
//
// GALAT (gagal, kode keluar 1):
//   • kutipan tidak ditemukan pada halaman PDF yang dinyatakan (atau di halaman web)
//   • dokumen di src/content/sumber.yaml tidak ada di sumber/INDEKS.md atau berkasnya hilang
// PERINGATAN (tidak menggagalkan):
//   • pola mirip dosis obat pada lapisan masyarakat (anti self-medication)
//   • penanda [TIDAK DITEMUKAN — PERLU CEK MANUAL] dan [KONFLIK SUMBER] yang masih ada
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { cariKutipan } from './lib/teks-sumber.mjs';

const AKAR = new URL('..', import.meta.url).pathname;
/** Baris komentar YAML ("# …") boleh menyebut penanda sebagai contoh; jangan dihitung. */
const tanpaKomentar = (s) => s.split('\n').filter((b) => !/^\s*#/.test(b)).join('\n');
const SUMBER_DIR = join(AKAR, 'sumber');
const galat = [];
const peringatan = [];
let jumlahKutipan = 0;

const sumber = parse(readFileSync(join(AKAR, 'src/content/sumber.yaml'), 'utf8'));
const petaSumber = new Map(sumber.map((s) => [s.id, s]));
const indeks = readFileSync(join(SUMBER_DIR, 'INDEKS.md'), 'utf8');

for (const s of sumber) {
  if (!indeks.includes(`| ${s.id} |`)) galat.push(`sumber.yaml: "${s.id}" belum tercantum di sumber/INDEKS.md`);
  if (!existsSync(join(SUMBER_DIR, s.berkas))) galat.push(`sumber.yaml: berkas "${s.berkas}" untuk "${s.id}" tidak ada di sumber/`);
}

// Pola yang menyerupai anjuran dosis. Lapisan masyarakat tidak boleh memuat dosis obat.
const POLA_DOSIS = [
  /\b\d+([.,]\d+)?\s?(mg|mcg|µg|ml|mL|cc|gram|g)\b/i,
  /\bmg\s?\/\s?kg/i,
  /\b\d+\s?(x|kali)\s?(sehari|per hari|dalam sehari)\b/i,
  /\bsetiap\s+\d+\s+jam\b/i,
  /\b\d+\s?(tablet|kapsul|sendok|sdt|sdm|tetes)\b/i,
];

function periksaBerkas(rel) {
  const data = parse(readFileSync(join(AKAR, rel), 'utf8'));
  const teksMentah = readFileSync(join(AKAR, rel), 'utf8');

  for (const k of data.kutipan ?? []) {
    jumlahKutipan++;
    const s = petaSumber.get(k.dokumen);
    if (!s) continue; // sudah ditangkap validasi build
    const berkas = join(SUMBER_DIR, s.berkas);
    if (!existsSync(berkas)) continue;
    const hal = cariKutipan(berkas, k.kutipan);
    const html = /\.html?$/i.test(s.berkas);
    if (hal.length === 0) {
      galat.push(`${rel}: kutipan "${k.id}" TIDAK ditemukan di ${s.berkas}`);
    } else if (!html && !hal.includes(k.halamanPdf)) {
      galat.push(`${rel}: kutipan "${k.id}" ditemukan di halamanPdf ${hal.join(', ')}, bukan ${k.halamanPdf} seperti yang tertulis`);
    }
  }

  // Lapisan masyarakat: cari pola dosis.
  for (const kl of data.klaim ?? []) {
    const m = kl.masyarakat ?? {};
    const teks = [...(m.penjelasan ?? []), ...(m.tips ?? []), ...(m.kapanKeFaskes ?? [])].map((p) => p.teks);
    teks.push(kl.pernyataan, kl.ringkasKartu);
    for (const t of teks) {
      for (const pola of POLA_DOSIS) {
        if (pola.test(t)) peringatan.push(`${rel}: klaim "${kl.id}" (lapisan masyarakat) memuat pola mirip dosis: "${t}"`);
      }
    }
  }

  const nTidak = (tanpaKomentar(teksMentah).match(/\[\s*TIDAK DITEMUKAN/gi) ?? []).length;
  const nKonflik = (teksMentah.match(/\[\s*KONFLIK SUMBER/gi) ?? []).length;
  if (nTidak) peringatan.push(`${rel}: ${nTidak} penanda [TIDAK DITEMUKAN — PERLU CEK MANUAL] (status: ${data.status})`);
  if (nKonflik) peringatan.push(`${rel}: ${nKonflik} penanda [KONFLIK SUMBER] (status: ${data.status})`);
}

for (const dir of ['src/content/topik', 'src/content/umum']) {
  for (const f of readdirSync(join(AKAR, dir)).filter((x) => x.endsWith('.yaml'))) periksaBerkas(`${dir}/${f}`);
}
const nTidakSumber = (tanpaKomentar(readFileSync(join(AKAR, 'src/content/sumber.yaml'), 'utf8')).match(/\[\s*TIDAK DITEMUKAN/gi) ?? []).length;
if (nTidakSumber) peringatan.push(`src/content/sumber.yaml: ${nTidakSumber} penanda [TIDAK DITEMUKAN — PERLU CEK MANUAL] pada metadata dokumen`);

console.log(`Diperiksa: ${sumber.length} dokumen, ${jumlahKutipan} kutipan.`);
if (peringatan.length) console.log(`\nPERINGATAN (${peringatan.length}):\n  • ${peringatan.join('\n  • ')}`);
if (galat.length) {
  console.error(`\nGALAT (${galat.length}):\n  • ${galat.join('\n  • ')}`);
  process.exit(1);
}
console.log('\n✓ Semua kutipan ditemukan pada halaman yang dinyatakan.');
