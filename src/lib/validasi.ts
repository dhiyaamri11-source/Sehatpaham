/**
 * Pagar keamanan konten yang tidak bisa dinyatakan dalam skema satu berkas
 * (rujukan lintas berkas, aturan status). Dipanggil saat build; kesalahan → build gagal.
 * Fungsi murni supaya mudah dites (tests/unit/validasi.test.ts).
 */
import { POLA_TIDAK_DITEMUKAN } from './penanda';
import type { Kutipan, Pernyataan, Sumber, StatusKonten, Topik, Umum } from './skema';

type EntriBerstatus = {
  status: StatusKonten;
  kutipan: Kutipan[];
  konflik: { dokumen: string[]; diutamakan: string; keputusanPeninjau?: string | undefined }[];
  peninjauan?: unknown;
};

function hitungKalimat(s: string): number {
  // Abaikan titik pada singkatan/angka umum ("No.", "1.5", "dll.") secara kasar.
  const bersih = s.replace(/\b(no|dll|dsb|dr|drg|mis|hal|thn|kab|kota|ayat)\./gi, '$1').replace(/\d\.\d/g, '0');
  return (bersih.match(/[.!?](\s|$)/g) ?? []).length || 1;
}

function periksaUmum(
  nama: string,
  entri: EntriBerstatus,
  pernyataan: Pernyataan[],
  dasarLain: string[][],
  sumber: Map<string, Sumber>,
): string[] {
  const galat: string[] = [];
  const idKutipan = new Set<string>();

  for (const k of entri.kutipan) {
    if (idKutipan.has(k.id)) galat.push(`${nama}: id kutipan "${k.id}" ganda`);
    idKutipan.add(k.id);
    if (!sumber.has(k.dokumen)) galat.push(`${nama}: kutipan "${k.id}" menunjuk dokumen "${k.dokumen}" yang tidak ada di src/content/sumber.yaml`);
    if (hitungKalimat(k.kutipan) > 2) galat.push(`${nama}: kutipan "${k.id}" lebih dari 2 kalimat`);
  }

  const semuaDasar = [...pernyataan.map((p) => p.dasar), ...dasarLain];
  for (const d of semuaDasar.flat()) {
    if (!idKutipan.has(d)) galat.push(`${nama}: dasar "${d}" tidak ada di daftar kutipan`);
  }

  for (const [i, k] of entri.konflik.entries()) {
    for (const d of [...k.dokumen, k.diutamakan]) {
      if (!sumber.has(d)) galat.push(`${nama}: konflik #${i + 1} menunjuk dokumen "${d}" yang tidak ada`);
    }
    if (!k.dokumen.includes(k.diutamakan)) galat.push(`${nama}: konflik #${i + 1}: "diutamakan" harus salah satu dari "dokumen"`);
  }

  // Aturan status
  if (entri.status !== 'draf-AI') {
    const dokumenDipakai = [...new Set(entri.kutipan.map((k) => k.dokumen))];
    const teksSemua = JSON.stringify(entri) + JSON.stringify(dokumenDipakai.map((d) => sumber.get(d)));
    if (POLA_TIDAK_DITEMUKAN.test(teksSemua)) {
      galat.push(`${nama}: berstatus "${entri.status}" tetapi masih memuat penanda [TIDAK DITEMUKAN — PERLU CEK MANUAL] (di entri atau di metadata dokumen sumbernya)`);
    }
    if (!entri.peninjauan) galat.push(`${nama}: berstatus "${entri.status}" tetapi belum ada data peninjauan`);
  }
  if (entri.status === 'terbit') {
    entri.konflik.forEach((k, i) => {
      if (!k.keputusanPeninjau?.trim()) galat.push(`${nama}: konflik #${i + 1} belum punya keputusanPeninjau; tidak boleh terbit`);
    });
  }
  return galat;
}

export function validasiTopik(id: string, t: Topik, sumber: Map<string, Sumber>): string[] {
  const nama = `topik/${id}.yaml`;
  const pernyataan: Pernyataan[] = [...t.tandaBahaya];
  for (const k of t.klaim) {
    pernyataan.push(...k.masyarakat.penjelasan, ...k.masyarakat.tips, ...k.masyarakat.kapanKeFaskes);
    pernyataan.push(...k.nakes.ringkasanKlinis, ...k.nakes.poinUntukPasien);
  }
  const galat = periksaUmum(nama, t, pernyataan, [], sumber);

  const idKlaim = new Set<string>();
  for (const k of t.klaim) {
    if (idKlaim.has(k.id)) galat.push(`${nama}: id klaim "${k.id}" ganda`);
    idKlaim.add(k.id);
  }
  const idSoal = new Set<string>();
  for (const s of t.kuis) {
    if (idSoal.has(s.id)) galat.push(`${nama}: id soal "${s.id}" ganda`);
    idSoal.add(s.id);
    if (s.jawabanBenar >= s.pilihan.length) galat.push(`${nama}: soal "${s.id}" jawabanBenar di luar jumlah pilihan`);
    if (!idKlaim.has(s.klaimTerkait)) galat.push(`${nama}: soal "${s.id}" menunjuk klaim "${s.klaimTerkait}" yang tidak ada`);
  }
  for (const [jenjang, m] of Object.entries(t.modulGuru)) {
    if (!m) continue;
    const total = m.aktivitas.reduce((a, b) => a + b.menit, 0);
    if (total !== m.durasiMenit) galat.push(`${nama}: modul ${jenjang} — jumlah menit aktivitas (${total}) ≠ durasiMenit (${m.durasiMenit})`);
  }
  return galat;
}

export function validasiUmum(id: string, u: Umum, sumber: Map<string, Sumber>): string[] {
  const pernyataan = u.kelompok.flatMap((k) => [...(k.pengantar ? [k.pengantar] : []), ...k.butir]);
  return periksaUmum(`umum/${id}.yaml`, u, pernyataan, u.nomorDarurat.map((n) => n.dasar), sumber);
}

/** Mode pratinjau menampilkan semua status; mode publik hanya "terbit". */
export function bolehTampil(status: StatusKonten, pratinjau: boolean): boolean {
  return pratinjau || status === 'terbit';
}

/** Konten dianggap perlu ditinjau ulang bila melewati batas bulan sejak tanggal tinjau. */
export function perluTinjauUlang(tanggalTinjau: Date, bulan: number, sekarang = new Date()): boolean {
  const batas = new Date(tanggalTinjau);
  batas.setMonth(batas.getMonth() + bulan);
  return sekarang > batas;
}
