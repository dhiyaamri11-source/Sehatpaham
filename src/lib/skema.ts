/**
 * Skema konten SehatPaham. Ini "kontrak" antara konten (YAML di src/content/) dan kode.
 * Penjelasan lengkap tiap field ada di CONTENT_GUIDE.md.
 */
import { z } from 'astro/zod';

const teksWajib = z.string().trim().min(1, 'tidak boleh kosong');
const idLokal = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'gunakan huruf kecil, angka, dan tanda hubung');
const tanggal = z.coerce.date();

// ───────────────────────── Dokumen sumber ─────────────────────────

export const JENIS_SUMBER = {
  'undang-undang': { label: 'Undang-Undang', hierarki: 1 },
  'peraturan-pemerintah': { label: 'Peraturan Pemerintah', hierarki: 2 },
  permenkes: { label: 'Peraturan Menteri Kesehatan', hierarki: 3 },
  'kmk-pnpk': { label: 'Keputusan Menteri Kesehatan / PNPK', hierarki: 4 },
  'pedoman-program-kemenkes': { label: 'Pedoman Program Kemenkes', hierarki: 5 },
  'buku-kia': { label: 'Buku Kesehatan Ibu dan Anak (KIA)', hierarki: 5 },
  'pedoman-organisasi-profesi': { label: 'Pedoman/Konsensus Organisasi Profesi', hierarki: 6 },
  'publikasi-organisasi-profesi': { label: 'Publikasi Edukasi Organisasi Profesi', hierarki: 7 },
} as const;
export type JenisSumber = keyof typeof JENIS_SUMBER;

export const skemaSumber = z.object({
  id: idLokal,
  jenis: z.enum(Object.keys(JENIS_SUMBER) as [JenisSumber, ...JenisSumber[]]),
  judul: teksWajib,
  /** Nama pendek untuk penanda rujukan, mis. "Permenkes 28/2021" atau "Buku KIA 2024". */
  singkatan: teksWajib.max(40),
  /** Nomor regulasi persis seperti di dokumen, atau penanda TIDAK DITEMUKAN. */
  nomor: teksWajib,
  tahun: z.union([z.number().int().min(1945).max(2100), teksWajib]),
  instansi: teksWajib,
  url: z.url(),
  tanggalUnduh: tanggal,
  /** Nama berkas di folder sumber/ (tidak ikut ke situs). */
  berkas: teksWajib,
  statusBerlaku: teksWajib,
  catatan: z.string().optional(),
});
export type Sumber = z.infer<typeof skemaSumber>;

// ───────────────────────── Kutipan & pernyataan ─────────────────────────

/** Satu kutipan dari dokumen sumber. Maksimal 2 kalimat, disalin persis. */
export const skemaKutipan = z.object({
  id: idLokal,
  dokumen: idLokal,
  /** Nomor halaman tercetak, mis. "88" atau "7"; untuk halaman web: "halaman web". */
  halaman: teksWajib,
  /** Urutan halaman di berkas PDF (bisa berbeda dari nomor tercetak). null untuk halaman web. */
  halamanPdf: z.number().int().positive().nullable(),
  /** Pasal/bab/judul bagian, mis. "Pasal 11 ayat (2)" atau "Perawatan Anak Sakit — Demam". */
  bagian: teksWajib,
  kutipan: teksWajib.max(450, 'kutipan terlalu panjang (maks. ±2 kalimat)'),
});
export type Kutipan = z.infer<typeof skemaKutipan>;

/** Setiap pernyataan medis wajib menunjuk minimal satu kutipan sebagai dasar. */
export const skemaPernyataan = z.object({
  teks: teksWajib,
  dasar: z.array(idLokal).min(1, 'setiap pernyataan wajib punya dasar kutipan'),
});
export type Pernyataan = z.infer<typeof skemaPernyataan>;

// ───────────────────────── Status alur kerja ─────────────────────────

export const STATUS_KONTEN = ['draf-AI', 'diverifikasi', 'terbit'] as const;
export type StatusKonten = (typeof STATUS_KONTEN)[number];

const skemaOrang = z.object({ nama: teksWajib, kredensial: teksWajib });

const skemaAlurKerja = {
  status: z.enum(STATUS_KONTEN),
  disusun: z.object({ oleh: teksWajib, tanggal }),
  peninjauan: z
    .object({
      ditinjauOleh: z.array(skemaOrang).min(1),
      tanggalTinjau: tanggal,
      tinjauUlangBulan: z.number().int().min(1).max(60).default(12),
    })
    .optional(),
};

const skemaKonflik = z.object({
  uraian: teksWajib,
  dokumen: z.array(idLokal).min(2),
  diutamakan: idLokal,
  alasan: teksWajib,
  /** Wajib diisi peninjau sebelum status "terbit". */
  keputusanPeninjau: z.string().optional(),
});

// ───────────────────────── Topik ─────────────────────────

export const STATUS_KLAIM = ['mitos', 'fakta', 'sebagian-benar'] as const;

const skemaKlaim = z.object({
  id: idLokal,
  pernyataan: teksWajib,
  status: z.enum(STATUS_KLAIM),
  /** Untuk sisi belakang kartu cetak. */
  ringkasKartu: teksWajib.max(220, 'ringkasKartu maks. 220 karakter agar muat di kartu'),
  masyarakat: z.object({
    penjelasan: z.array(skemaPernyataan).min(1),
    tips: z.array(skemaPernyataan).default([]),
    kapanKeFaskes: z.array(skemaPernyataan).default([]),
  }),
  nakes: z.object({
    ringkasanKlinis: z.array(skemaPernyataan).min(1),
    poinUntukPasien: z.array(skemaPernyataan).min(1),
    /** Saran komunikasi (nada, cara merespons). Bukan pernyataan medis, tidak butuh kutipan. */
    catatanKomunikasi: z.string().optional(),
  }),
});
export type Klaim = z.infer<typeof skemaKlaim>;

const skemaSoal = z.object({
  id: idLokal,
  pertanyaan: teksWajib,
  pilihan: z.array(teksWajib).min(2).max(5),
  jawabanBenar: z.number().int().min(0),
  pembahasan: teksWajib,
  klaimTerkait: idLokal,
});

const skemaModul = z.object({
  durasiMenit: z.number().int().min(15).max(30),
  tujuanBelajar: z.array(teksWajib).min(1),
  bahan: z.array(teksWajib).default([]),
  aktivitas: z.array(z.object({ menit: z.number().int().positive(), langkah: teksWajib })).min(1),
  pertanyaanDiskusi: z.array(teksWajib).min(1),
});

export const KATEGORI = {
  anak: 'Kesehatan Anak',
  imunisasi: 'Imunisasi',
  obat: 'Obat & Antibiotik',
} as const;

export const skemaTopik = z.object({
  judul: teksWajib,
  ringkasan: teksWajib.max(200),
  kategori: z.enum(Object.keys(KATEGORI) as [keyof typeof KATEGORI, ...(keyof typeof KATEGORI)[]]),
  urutan: z.number().int().default(100),
  ...skemaAlurKerja,
  kutipan: z.array(skemaKutipan).min(1, 'topik wajib punya minimal satu kutipan sumber'),
  konflik: z.array(skemaKonflik).default([]),
  klaim: z.array(skemaKlaim).min(1),
  tandaBahaya: z.array(skemaPernyataan).min(1, 'setiap topik wajib punya bagian tanda bahaya'),
  kuis: z.array(skemaSoal).min(3, 'minimal 3 soal kuis'),
  modulGuru: z
    .object({ sd: skemaModul.optional(), smp: skemaModul.optional(), sma: skemaModul.optional() })
    .default({}),
});
export type Topik = z.infer<typeof skemaTopik>;

// ───────────────────────── Informasi umum (tanda bahaya umum & nomor darurat) ─────────────────────────

export const skemaUmum = z.object({
  judul: teksWajib,
  ...skemaAlurKerja,
  kutipan: z.array(skemaKutipan).min(1),
  konflik: z.array(skemaKonflik).default([]),
  kelompok: z.array(z.object({ judul: teksWajib, pengantar: skemaPernyataan.optional(), butir: z.array(skemaPernyataan).min(1) })).min(1),
  nomorDarurat: z.array(z.object({ nomor: teksWajib, layanan: teksWajib, dasar: z.array(idLokal).min(1) })).default([]),
});
export type Umum = z.infer<typeof skemaUmum>;
