# SehatPaham (prototipe MVP)

Platform belajar kesehatan yang seru, valid, dan dekat dengan keseharian, berbasis **dokumen resmi Indonesia**.
Dibuat sebagai prototipe Gagasan Kreatif. **Bukan alat diagnosis**: tidak ada pemeriksa gejala, kalkulator diagnosis, atau dosis obat untuk masyarakat.

## Fitur

| Fitur | Halaman |
| --- | --- |
| Kartu **Mitos vs Fakta** (ketuk/geser untuk membalik): status, penjelasan awam, tips, kapan ke faskes, rujukan bernomor | `/topik/<id>/` |
| **Dua lapisan pembaca** dari satu sumber konten: masyarakat dan tenaga kesehatan (ringkasan klinis, poin untuk pasien) | tab di halaman topik |
| **Kuis** per topik dengan pembahasan | `/topik/<id>/kuis/` |
| **Progres & lencana** (tersimpan hanya di perangkat, tanpa akun) | `/progres/` |
| **Kartu cetak** seukuran kartu remi, 9 per A4, sisi belakang dicerminkan untuk cetak bolak-balik | `/cetak/` |
| **Modul guru** SD/SMP/SMA (15–30 menit), siap cetak | `/guru/` |
| **Tanda bahaya** di setiap halaman + halaman tanda bahaya umum | `/tanda-bahaya/` |
| **Offline (PWA)**: seluruh situs tersimpan setelah kunjungan pertama, bisa dipasang di layar utama | semua |
| Metode, hierarki sumber, alur verifikasi | `/tentang/` |

## Aturan konten (ringkas)

- Sumber **hanya** dokumen resmi yang berlaku di Indonesia: PNPK (KMK), Permenkes, UU Kesehatan, pedoman program Kemenkes, Buku KIA, dan pedoman organisasi profesi bila PNPK tidak ada.
- Setiap pernyataan menunjuk ke kutipan (dokumen, nomor, tahun, halaman, kutipan ≤ 2 kalimat). Kutipan dicocokkan otomatis dengan teks PDF (`npm run cek-konten`).
- Yang belum bisa dipastikan ditulis `[TIDAK DITEMUKAN — PERLU CEK MANUAL]`; perbedaan antarsumber ditandai `[KONFLIK SUMBER]`.
- Status konten: `draf-AI` → `diverifikasi` → `terbit`. **Hanya `terbit` yang tampil di versi publik.** Build gagal bila konten berstatus diverifikasi/terbit masih memuat penanda TIDAK DITEMUKAN atau belum punya data peninjau.

Panduan lengkap untuk penyusun dan peninjau: **[CONTENT_GUIDE.md](CONTENT_GUIDE.md)**. Daftar dokumen sumber: **[sumber/INDEKS.md](sumber/INDEKS.md)**.

## Status konten saat ini

Tiga topik (Demam pada Anak, Imunisasi, Antibiotik) dan halaman tanda bahaya umum masih **`draf-AI`**: disusun asisten AI dan belum ditinjau tenaga kesehatan. Akibatnya:

- **Versi publik masih kosong** (beranda, daftar topik, kartu cetak, dan modul menulis "Belum ada topik yang terbit").
- Untuk peninjauan atau demo, gunakan **build pratinjau** (`npm run build:pratinjau`). Semua halaman pratinjau diberi pita "Mode pratinjau" dan banner status, dan kartu cetaknya berlabel "DRAF".
- Masih ada 8 penanda `[TIDAK DITEMUKAN — PERLU CEK MANUAL]` (3 di konten, 5 di metadata dokumen sumber) yang harus diselesaikan peninjau sebelum status bisa dinaikkan. `npm run cek-konten` menampilkan daftarnya.

## Menjalankan

Butuh Node.js 22+.

```bash
npm install
npm run dev              # server pengembangan (http://localhost:4321), versi publik
npm run dev:pratinjau    # server pengembangan yang juga menampilkan konten draf
npm run build            # build publik ke dist/
npm run build:pratinjau  # build yang menampilkan semua status (peninjauan/demo)
npm run sajikan          # menyajikan dist/ di http://localhost:4321 (termasuk service worker)
```

### Pemeriksaan

```bash
npm run verify       # cek tipe + tes unit + build publik + cek kebocoran draf + anggaran ukuran
npm run cek-konten   # cocokkan setiap kutipan dengan halaman PDF (butuh poppler-utils)
npm run test:e2e     # build pratinjau + tes Playwright (ponsel & desktop)
npm run lighthouse   # audit Lighthouse halaman utama (jalankan setelah build; set CHROME_PATH bila perlu)
npm run lembar-tinjauan  # PDF lembar tinjauan untuk peninjau → tinjauan/lembar-tinjauan.pdf
```

| Pemeriksaan | Isi |
| --- | --- |
| `astro check` | TypeScript ketat di seluruh proyek |
| Tes unit (Vitest) | validasi skema & aturan status, penomoran rujukan, penyimpanan aman, logika progres/lencana, tata letak cetak, daftar offline, kontras warna WCAG |
| `cek-publik` | build publik tidak memuat jejak konten yang belum terbit maupun penanda TIDAK DITEMUKAN |
| `cek-anggaran` | ≤ 40 KB gzip per halaman (HTML+CSS+JS), JS ≤ 12 KB per halaman, total offline ≤ 1 MB |
| `cek-konten` | setiap kutipan benar-benar ada di halaman PDF yang disebut; peringatan pola dosis di lapisan masyarakat |
| Tes e2e (Playwright) | aksesibilitas (axe, WCAG 2.2 AA) di semua jenis halaman, tidak ada isian/formulir, tidak ada geser horizontal, kartu (ketuk, geser, keyboard, gerak dikurangi), tab nakes, kuis, progres, lencana, penyimpanan diblokir, tanpa JavaScript, ukuran kartu cetak & PDF A4, offline & pembaruan versi |

Hasil terakhir: 70 tes unit dan 200 tes e2e lulus. Lighthouse (ponsel, 4G lambat) mendapat 100 untuk Performance, Accessibility, Best Practices, dan SEO di 8 halaman utama. Halaman terbesar sekitar 15 KB gzip.

## Deploy ke GitHub Pages

Alur kerja `.github/workflows/deploy.yml` menjalankan semua pemeriksaan (termasuk `cek-konten` dan tes e2e) pada setiap push dan pull request, lalu menerbitkan **build publik** dari cabang `main`.

1. Buat repositori GitHub dan push proyek ini ke cabang `main`.
2. Di GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Push ke `main`. Alamat situs muncul di ringkasan workflow (misalnya `https://<user>.github.io/<repo>/`).

Base path dan alamat situs diisi otomatis oleh `actions/configure-pages`. Untuk build manual:

```bash
SITE_URL=https://<user>.github.io BASE_PATH=/<nama-repo> npm run build
```

Untuk Vercel atau domain sendiri, biarkan `BASE_PATH` kosong. Folder `sumber/` (PDF, sekitar 24 MB) ikut di repositori untuk pemeriksaan kutipan, tetapi tidak ikut ke situs.

## Offline (PWA)

- Service worker dibuat otomatis saat build oleh `integrasi/service-worker.mjs`: semua berkas di `dist/` (kecuali `sw.js` dan `404.html`) disimpan untuk offline. Versinya berupa hash isi build, jadi setiap perubahan konten menghasilkan versi baru.
- Strategi cache-first (hemat kuota saat sinyal lemah). Versi baru menunggu sampai pengguna memilih **Muat ulang**; pemasangan pertama tidak memuat ulang halaman.
- Halaman yang belum tersimpan saat offline diarahkan ke `/offline/`.
- Service worker hanya aktif di build produksi, tidak di `npm run dev`.
- Ikon PNG dibuat dari desain SVG dengan `node scripts/buat-ikon.mjs` (hasilnya di-commit di `public/icons/`).

## Struktur

```
src/
  content/topik/*.yaml     satu berkas per topik (klaim, kutipan, kuis, modul guru)
  content/umum/            tanda bahaya umum & nomor darurat
  content/sumber.yaml      metadata dokumen sumber
  lib/skema.ts, validasi.ts  aturan konten (build gagal bila dilanggar)
  config/                  teks antarmuka, lencana, jenjang (bukan konten medis)
  components/, pages/, layouts/, scripts/ (JS klien), styles/
sumber/                    PDF dokumen resmi + INDEKS.md (tidak ikut ke situs)
integrasi/                 integrasi build service worker
scripts/                   pemeriksa konten, kebocoran, anggaran, Lighthouse, server statis, pembuat ikon
tests/unit/, tests/e2e/    Vitest & Playwright
dokumentasi/               tangkapan layar per tahap
```

## Batasan prototipe

- Tanpa akun dan tanpa server: progres tidak berpindah antarperangkat.
- Konten belum ditinjau tenaga kesehatan (lihat "Status konten saat ini").
- Tidak ada analitik atau pelacakan.

## Status tahap

- [x] Tahap 0 — Fondasi
- [x] Tahap 1 — Skema konten, sumber, 3 entri draf-AI, CONTENT_GUIDE.md
- [x] Tahap 2 — Halaman inti
- [x] Tahap 3 — Kartu interaktif & toggle nakes
- [x] Tahap 4 — Kuis, progres, lencana
- [x] Tahap 5 — Kartu cetak & modul guru
- [x] Tahap 6 — PWA offline
- [x] Tahap 7 — Anggaran ukuran, Lighthouse, workflow GitHub Pages
