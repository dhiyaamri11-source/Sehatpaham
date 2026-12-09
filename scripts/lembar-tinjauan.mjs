#!/usr/bin/env node
// Membuat PDF "Lembar Tinjauan" untuk peninjau tenaga kesehatan:
// setiap kalimat di situs berdampingan dengan kutipan dokumen, halaman, hasil cek otomatis,
// dan kolom penilaian + catatan untuk diisi tangan.
//
//   npm run lembar-tinjauan            → tinjauan/lembar-tinjauan.pdf
//
// Butuh: Playwright + Chromium (sudah ada untuk tes e2e) dan pdftotext (poppler-utils) untuk cek kutipan.
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { chromium } from 'playwright';
import { cariKutipan } from './lib/teks-sumber.mjs';

const AKAR = new URL('..', import.meta.url).pathname;
const KELUAR = join(AKAR, 'tinjauan');
const POLA_TD = /\[\s*TIDAK DITEMUKAN[^\]]*\]/gi;

const sumber = parse(readFileSync(join(AKAR, 'src/content/sumber.yaml'), 'utf8'));
const petaSumber = new Map(sumber.map((s) => [s.id, s]));
const dirTopik = join(AKAR, 'src/content/topik');
const topik = readdirSync(dirTopik)
  .filter((f) => f.endsWith('.yaml'))
  .map((f) => ({ id: f.replace(/\.yaml$/, ''), ...parse(readFileSync(join(dirTopik, f), 'utf8')) }))
  .sort((a, b) => (a.urutan ?? 100) - (b.urutan ?? 100));
const umum = parse(readFileSync(join(AKAR, 'src/content/umum/tanda-bahaya.yaml'), 'utf8'));

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/** Escape + sorot penanda TIDAK DITEMUKAN. */
const teks = (s) => esc(s).replace(/\[\s*TIDAK DITEMUKAN[^\]]*\]/gi, (m) => `<mark>${m}</mark>`);
const adaTD = (s) => POLA_TD.test(String(s ?? '')) && !(POLA_TD.lastIndex = 0);
const tgl = (d) => new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const LABEL_STATUS = { mitos: 'MITOS', fakta: 'FAKTA', 'sebagian-benar': 'SEBAGIAN BENAR' };
const KOTAK = '<span class="kotak"></span>';
const PENILAIAN = `<td class="nilai">${KOTAK} Sesuai<br>${KOTAK} Ubah<br>${KOTAK} Hapus</td><td class="catatan"></td>`;

// Cek otomatis: apakah kutipan benar-benar ada di halaman PDF yang disebut.
const cacheCek = new Map();
function cek(k) {
  const s = petaSumber.get(k.dokumen);
  if (!s) return { ok: false, teks: 'dokumen tidak dikenal' };
  const kunci = `${k.dokumen}|${k.kutipan}`;
  if (!cacheCek.has(kunci)) {
    try {
      cacheCek.set(kunci, cariKutipan(join(AKAR, 'sumber', s.berkas), k.kutipan));
    } catch {
      cacheCek.set(kunci, null);
    }
  }
  const hal = cacheCek.get(kunci);
  if (hal === null) return { ok: false, teks: 'tidak bisa dicek otomatis' };
  if (!s.berkas.endsWith('.pdf')) return hal.length ? { ok: true, teks: 'ditemukan di halaman web' } : { ok: false, teks: 'TIDAK ditemukan di halaman web' };
  if (k.halamanPdf && hal.includes(k.halamanPdf)) return { ok: true, teks: `ditemukan di PDF hlm. ${k.halamanPdf}` };
  return { ok: false, teks: hal.length ? `ditemukan di PDF hlm. ${hal.join(', ')} (bukan ${k.halamanPdf})` : 'TIDAK ditemukan di PDF' };
}

function selKutipan(dasar, peta) {
  return dasar
    .map((id) => {
      const k = peta.get(id);
      if (!k) return `<p class="galat">Kutipan “${esc(id)}” tidak ada</p>`;
      const s = petaSumber.get(k.dokumen);
      const c = cek(k);
      const hlm = `hlm. ${esc(k.halaman)}${k.halamanPdf ? ` · PDF ${k.halamanPdf}` : ''}`;
      return `<div class="kutip"><p class="kutip__sumber"><b>${esc(s?.singkatan ?? k.dokumen)}</b> · ${esc(k.bagian)} · ${hlm}</p>
        <p class="kutip__isi">“${teks(k.kutipan)}”</p>
        <p class="cek ${c.ok ? 'cek--ok' : 'cek--tidak'}">${c.ok ? '✓' : '✗'} Cek otomatis: ${esc(c.teks)}</p></div>`;
    })
    .join('');
}

function tabelPernyataan(baris, peta, mulai = 1) {
  if (!baris.length) return '';
  return `<table class="tabel">
    <colgroup><col class="c-no"><col class="c-bagian"><col class="c-teks"><col class="c-dasar"><col class="c-nilai"><col class="c-catatan"></colgroup>
    <thead><tr><th>No</th><th>Bagian</th><th>Kalimat di situs</th><th>Dasar: kutipan dokumen</th><th>Penilaian</th><th>Catatan peninjau</th></tr></thead>
    <tbody>${baris
      .map((b, i) => `<tr class="${adaTD(b.teks) ? 'baris-td' : ''}"><td class="no">${mulai + i}</td><td class="bagian">${b.bagian}</td>
        <td>${teks(b.teks)}</td><td>${selKutipan(b.dasar, peta)}</td>${PENILAIAN}</tr>`)
      .join('')}</tbody></table>`;
}

function tabelTanpaRujukan(baris) {
  if (!baris.length) return '';
  return `<table class="tabel">
    <colgroup><col class="c-no"><col class="c-bagian"><col class="c-lebar"><col class="c-nilai"><col class="c-catatan"></colgroup>
    <thead><tr><th>No</th><th>Bagian</th><th>Teks di situs</th><th>Penilaian</th><th>Catatan peninjau</th></tr></thead>
    <tbody>${baris
      .map((b, i) => `<tr><td class="no">${i + 1}</td><td class="bagian">${b.bagian}</td><td>${b.html}</td>${PENILAIAN}</tr>`)
      .join('')}</tbody></table>`;
}

const kotakPeninjau = `<table class="peninjau"><tr><td>Nama peninjau</td><td></td><td>Kredensial (mis. dr., Sp.A, STR)</td><td></td></tr>
  <tr><td>Tanggal tinjau</td><td></td><td>Tanda tangan</td><td></td></tr>
  <tr><td colspan="4">Keputusan: ${KOTAK} Naikkan ke <b>diverifikasi</b> &nbsp; ${KOTAK} Perlu perbaikan dulu &nbsp; ${KOTAK} Setuju <b>terbit</b></td></tr></table>`;

function bagianTopik(t, n) {
  const peta = new Map(t.kutipan.map((k) => [k.id, k]));
  const baris = [];
  t.klaim.forEach((k, i) => {
    const ke = `Klaim ${i + 1}`;
    const tambah = (daftar, label) => daftar.forEach((p) => baris.push({ ...p, bagian: `${ke} · ${label}` }));
    tambah(k.masyarakat.penjelasan, 'Masyarakat: penjelasan');
    tambah(k.masyarakat.tips ?? [], 'Masyarakat: tips');
    tambah(k.masyarakat.kapanKeFaskes ?? [], 'Masyarakat: kapan ke faskes');
    tambah(k.nakes.ringkasanKlinis, 'Nakes: ringkasan klinis');
    tambah(k.nakes.poinUntukPasien, 'Nakes: poin untuk pasien');
  });
  t.tandaBahaya.forEach((p) => baris.push({ ...p, bagian: 'Tanda bahaya' }));

  const tanpa = [];
  t.klaim.forEach((k, i) => {
    tanpa.push({ bagian: `Klaim ${i + 1} · klaim & status`, html: `“${esc(k.pernyataan)}”<br><b class="status">Status di situs: ${LABEL_STATUS[k.status]}</b>` });
    tanpa.push({ bagian: `Klaim ${i + 1} · sisi belakang kartu cetak`, html: esc(k.ringkasKartu) });
    if (k.nakes.catatanKomunikasi) tanpa.push({ bagian: `Klaim ${i + 1} · catatan komunikasi (nakes)`, html: esc(k.nakes.catatanKomunikasi) });
  });
  t.kuis.forEach((q, i) => {
    const pilihan = q.pilihan.map((p, j) => `${String.fromCharCode(65 + j)}. ${esc(p)}${j === q.jawabanBenar ? ' <b>← kunci</b>' : ''}`).join('<br>');
    tanpa.push({ bagian: `Kuis soal ${i + 1}`, html: `<b>${esc(q.pertanyaan)}</b><br>${pilihan}<br><i>Pembahasan:</i> ${esc(q.pembahasan)}<br><span class="kecil">Harus sesuai klaim “${esc(t.klaim.find((k) => k.id === q.klaimTerkait)?.pernyataan ?? q.klaimTerkait)}”</span>` });
  });
  for (const [j, m] of Object.entries(t.modulGuru ?? {})) {
    if (!m) continue;
    const isi = [
      `<b>Tujuan:</b> ${m.tujuanBelajar.map(esc).join(' • ')}`,
      `<b>Kegiatan (${m.durasiMenit} menit):</b> ${m.aktivitas.map((a) => `${a.menit}′ ${esc(a.langkah)}`).join(' • ')}`,
      `<b>Diskusi:</b> ${m.pertanyaanDiskusi.map(esc).join(' • ')}`,
    ].join('<br>');
    tanpa.push({ bagian: `Modul guru ${j.toUpperCase()}`, html: isi });
  }

  const konflik = (t.konflik ?? []).length
    ? `<h3>Konflik antarsumber</h3>${tabelTanpaRujukan(t.konflik.map((k) => ({ bagian: 'Konflik', html: `${esc(k.uraian)}<br>Dokumen: ${k.dokumen.map((d) => esc(petaSumber.get(d)?.singkatan ?? d)).join('; ')} · diutamakan: <b>${esc(petaSumber.get(k.diutamakan)?.singkatan ?? k.diutamakan)}</b> — ${esc(k.alasan)}<br><b>Keputusan peninjau (wajib sebelum terbit):</b> ${esc(k.keputusanPeninjau ?? '…………………………')}` })))}`
    : '';

  const penanda = baris.filter((b) => adaTD(b.teks));
  return `<section class="topik">
    <h2>${n}. ${esc(t.judul)}</h2>
    <p class="meta">Berkas: <code>src/content/topik/${esc(t.id)}.yaml</code> · Status: <b>${esc(t.status)}</b> · Disusun: ${esc(t.disusun.oleh)}, ${tgl(t.disusun.tanggal)} ·
      ${t.klaim.length} klaim, ${baris.length} kalimat berujukan, ${t.kutipan.length} kutipan</p>
    ${penanda.length ? `<div class="wajib"><b>Wajib diselesaikan sebelum status bisa naik:</b> ${penanda.length} kalimat bertanda <mark>[TIDAK DITEMUKAN — PERLU CEK MANUAL]</mark> (baris berlatar kuning). Isi dari dokumen resmi beserta halamannya, atau hapus kalimatnya.</div>` : ''}
    <h3>A. Kalimat medis dan dasarnya</h3>
    <p class="petunjuk">Cocokkan setiap kalimat dengan kutipannya. Kalimat harus setia pada isi kutipan, tidak melebih-lebihkan, dan aman untuk pembaca awam. Buka PDF di folder <code>sumber/</code> pada halaman “PDF” yang tertulis untuk melihat konteksnya.</p>
    ${tabelPernyataan(baris, peta)}
    <h3>B. Teks tanpa kutipan langsung (klaim, kartu cetak, kuis, modul guru)</h3>
    <p class="petunjuk">Teks ini tidak punya nomor rujukan sendiri. Pastikan isinya sejalan dengan kalimat di bagian A dan status mitos/fakta-nya benar.</p>
    ${tabelTanpaRujukan(tanpa)}
    ${konflik}
    <h3>Pengesahan topik ini</h3>
    ${kotakPeninjau}
  </section>`;
}

function bagianUmum(n) {
  const peta = new Map(umum.kutipan.map((k) => [k.id, k]));
  const baris = [];
  umum.kelompok.forEach((g) => g.butir.forEach((p) => baris.push({ ...p, bagian: esc(g.judul) })));
  (umum.nomorDarurat ?? []).forEach((d) => baris.push({ teks: `${d.nomor} — ${d.layanan}`, dasar: d.dasar, bagian: 'Nomor darurat' }));
  return `<section class="topik">
    <h2>${n}. ${esc(umum.judul)} (halaman /tanda-bahaya/)</h2>
    <p class="meta">Berkas: <code>src/content/umum/tanda-bahaya.yaml</code> · Status: <b>${esc(umum.status)}</b> · ${baris.length} kalimat berujukan</p>
    ${tabelPernyataan(baris, peta)}
    <h3>Pengesahan halaman ini</h3>${kotakPeninjau}
  </section>`;
}

function bagianSumber(n) {
  const baris = sumber.map((s) => ({
    bagian: `<code>${esc(s.id)}</code>`,
    html: `<b>${esc(s.judul)}</b><br>${esc(s.nomor)}${String(s.nomor).includes(String(s.tahun)) ? "" : ` · ${esc(s.tahun)}`} · ${esc(s.instansi)}<br>Status berlaku: ${teks(s.statusBerlaku)}${s.catatan ? `<br><span class="kecil">${teks(s.catatan)}</span>` : ''}<br><span class="kecil">Berkas: sumber/${esc(s.berkas)} · diunduh ${esc(s.tanggalUnduh)} · ${esc(s.url)}</span>`,
  }));
  return `<section class="topik"><h2>${n}. Dokumen sumber</h2>
    <p class="petunjuk">Periksa bahwa setiap dokumen resmi, masih berlaku, dan keterangannya benar. Penanda <mark>[TIDAK DITEMUKAN — PERLU CEK MANUAL]</mark> di sini juga menahan kenaikan status topik yang memakai dokumen tersebut.</p>
    ${tabelTanpaRujukan(baris)}</section>`;
}

// Ringkasan sampul
const semuaPenanda = [
  ...topik.flatMap((t) => [JSON.stringify(t)].map((s) => [t.judul, (s.match(POLA_TD) ?? []).length])),
  ['Tanda bahaya umum', (JSON.stringify(umum).match(POLA_TD) ?? []).length],
  ['Dokumen sumber', sumber.reduce((n, s) => n + (JSON.stringify(s).match(POLA_TD) ?? []).length, 0)],
];
const hariIni = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

let n = 0;
const isi = [...topik.map((t) => bagianTopik(t, ++n)), bagianUmum(++n), bagianSumber(++n)].join('');
const jumlahCek = [...cacheCek.values()];
const gagalCek = [...cacheCek.entries()].filter(([, v]) => !v || !v.length).length;

const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Lembar Tinjauan Konten SehatPaham</title>
<style>
  @page { size: A4 landscape; margin: 12mm 11mm 14mm; }
  * { box-sizing: border-box; }
  body { font: 9pt/1.38 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #1c2a2a; margin: 0; }
  h1 { font-size: 22pt; margin: 0 0 3mm; color: #08514b; }
  h2 { font-size: 15pt; color: #08514b; margin: 0 0 2mm; border-bottom: 1.2pt solid #0b6b63; padding-bottom: 1.5mm; }
  h3 { font-size: 11pt; margin: 5mm 0 1.5mm; break-after: avoid; }
  p { margin: 0 0 2mm; }
  code { font-size: 8pt; background: #f1f5f4; padding: 0 1mm; border-radius: 1mm; }
  mark { background: #ffe066; padding: 0 0.5mm; font-weight: 700; }
  .sampul { break-after: page; }
  .sampul ol li, .sampul ul li { margin-bottom: 1.2mm; }
  .topik { break-before: page; }
  .meta { color: #4a5a59; }
  .petunjuk { color: #4a5a59; font-style: italic; }
  .wajib { border: 1.2pt solid #b8860b; background: #fff8db; padding: 2mm 3mm; border-radius: 1.5mm; margin: 2mm 0; }
  table { border-collapse: collapse; width: 100%; }
  .tabel th, .tabel td { border: 0.6pt solid #9aa8a6; padding: 1.4mm 1.8mm; vertical-align: top; text-align: left; }
  .tabel thead th { background: #e3f2ef; font-size: 8.5pt; }
  .tabel thead { display: table-header-group; }
  .tabel tr { break-inside: avoid; }
  .c-no { width: 7mm; } .c-bagian { width: 30mm; } .c-teks { width: 74mm; } .c-dasar { width: 92mm; } .c-lebar { width: 166mm; } .c-nilai { width: 19mm; } .c-catatan { width: auto; }
  .no { text-align: center; color: #4a5a59; }
  .bagian { font-size: 8pt; color: #4a5a59; }
  .baris-td td { background: #fff8db; }
  .kutip + .kutip { border-top: 0.5pt dashed #c5d0ce; margin-top: 1.2mm; padding-top: 1.2mm; }
  .kutip p { margin: 0; }
  .kutip__sumber { font-size: 8pt; color: #08514b; }
  .kutip__isi { font-style: italic; }
  .cek { font-size: 7.5pt; } .cek--ok { color: #1d7135; } .cek--tidak { color: #b42318; font-weight: 700; }
  .nilai { font-size: 8pt; line-height: 1.9; white-space: nowrap; }
  .kotak { display: inline-block; width: 3mm; height: 3mm; border: 0.8pt solid #1c2a2a; vertical-align: -0.4mm; margin-right: 0.8mm; }
  .status { color: #b9461c; }
  .kecil { font-size: 7.5pt; color: #4a5a59; }
  .galat { color: #b42318; font-weight: 700; }
  .peninjau td { border: 0.6pt solid #9aa8a6; padding: 3mm 2mm; height: 10mm; }
  .peninjau td:nth-child(odd) { width: 38mm; background: #f1f5f4; font-size: 8.5pt; }
  .ringkas td, .ringkas th { border: 0.6pt solid #9aa8a6; padding: 1.2mm 2mm; text-align: left; }
  .ringkas th { background: #e3f2ef; }
  .dua { display: grid; grid-template-columns: 1fr 1fr; gap: 8mm; }
</style></head><body>
<section class="sampul">
  <h1>Lembar Tinjauan Konten SehatPaham</h1>
  <p class="meta">Dibuat ${hariIni} dari isi repositori saat ini · semua konten berstatus <b>draf-AI</b> (disusun asisten AI, belum ditinjau tenaga kesehatan)</p>
  <div class="dua">
    <div>
      <h3>Cara memakai lembar ini</h3>
      <ol>
        <li>Untuk setiap baris, bandingkan <b>kalimat di situs</b> dengan <b>kutipan dokumen</b> di sebelahnya. Buka PDF di folder <code>sumber/</code> pada nomor “PDF” yang tertulis bila perlu melihat konteks.</li>
        <li>Centang <b>Sesuai</b>, <b>Ubah</b>, atau <b>Hapus</b>. Untuk “Ubah”, tulis usulan kalimat di kolom catatan.</li>
        <li>Baris berlatar <mark>kuning</mark> berisi <b>[TIDAK DITEMUKAN — PERLU CEK MANUAL]</b>: isi dari dokumen resmi (judul, nomor, halaman, kutipan) atau hapus kalimatnya.</li>
        <li>“Cek otomatis” hanya memastikan kutipan benar-benar tertulis di halaman PDF yang disebut. Kesesuaian makna dan keamanan pesan tetap penilaian Anda.</li>
        <li>Bagian B (klaim, kartu cetak, kuis, modul guru) tidak punya rujukan sendiri; pastikan sejalan dengan bagian A.</li>
        <li>Isi kotak pengesahan di akhir setiap topik. Data peninjau dimasukkan ke berkas YAML (lihat <code>CONTENT_GUIDE.md</code>).</li>
      </ol>
      <h3>Aturan yang berlaku</h3>
      <ul>
        <li>Sumber hanya dokumen resmi yang berlaku di Indonesia (PNPK/KMK, Permenkes, UU, pedoman Kemenkes, Buku KIA, pedoman organisasi profesi bila PNPK tidak ada).</li>
        <li>Tidak ada diagnosis, pemeriksa gejala, atau dosis obat di lapisan masyarakat.</li>
        <li>Nada netral, tidak menyalahkan masyarakat maupun tenaga kesehatan.</li>
      </ul>
    </div>
    <div>
      <h3>Ringkasan</h3>
      <table class="ringkas"><thead><tr><th>Bagian</th><th>Status</th><th>Penanda TIDAK DITEMUKAN</th></tr></thead><tbody>
        ${topik.map((t, i) => `<tr><td>${i + 1}. ${esc(t.judul)}</td><td>${esc(t.status)}</td><td>${semuaPenanda[i][1]}</td></tr>`).join('')}
        <tr><td>${topik.length + 1}. Tanda bahaya umum</td><td>${esc(umum.status)}</td><td>${semuaPenanda[topik.length][1]}</td></tr>
        <tr><td>${topik.length + 2}. Dokumen sumber</td><td>–</td><td>${semuaPenanda[topik.length + 1][1]}</td></tr>
      </tbody></table>
      <p style="margin-top:3mm">Cek otomatis kutipan: <b>${jumlahCek.length - gagalCek} dari ${jumlahCek.length}</b> kutipan ditemukan di dokumennya${gagalCek ? ` — <span class="galat">${gagalCek} perlu dicek</span>` : ''}.</p>
      <h3>Identitas peninjau</h3>${kotakPeninjau}
    </div>
  </div>
</section>
${isi}
</body></html>`;

mkdirSync(KELUAR, { recursive: true });
writeFileSync(join(KELUAR, 'lembar-tinjauan.html'), html);
const peramban = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const halaman = await peramban.newPage();
await halaman.setContent(html, { waitUntil: 'load' });
await halaman.pdf({
  path: join(KELUAR, 'lembar-tinjauan.pdf'),
  preferCSSPageSize: true,
  printBackground: true,
  displayHeaderFooter: true,
  headerTemplate: '<span></span>',
  footerTemplate: `<div style="font-size:7pt;color:#4a5a59;width:100%;padding:0 11mm;display:flex;justify-content:space-between"><span>Lembar Tinjauan Konten SehatPaham · ${hariIni}</span><span>Halaman <span class="pageNumber"></span> dari <span class="totalPages"></span></span></div>`,
});
await peramban.close();
console.log(`✓ tinjauan/lembar-tinjauan.pdf (${jumlahCek.length} kutipan dicek, ${gagalCek} gagal)`);
