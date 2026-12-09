# SehatPaham (prototipe MVP)

Platform belajar kesehatan berbasis dokumen resmi Indonesia. **Bukan alat diagnosis.**

## Menjalankan

```bash
npm install
npm run dev        # server pengembangan di http://localhost:4321
npm run dev:pratinjau   # seperti dev, tetapi menampilkan konten berstatus draf
npm run verify          # cek tipe + tes unit + build publik
npm run build:pratinjau # build yang menampilkan semua status (untuk peninjauan/demo)
npm run cek-konten      # cocokkan setiap kutipan dengan halaman PDF (butuh poppler-utils)
npm run preview         # menyajikan hasil build dari dist/
```

Build untuk GitHub Pages (situs proyek):

```bash
SITE_URL=https://<user>.github.io BASE_PATH=/<nama-repo> npm run build
```

## Struktur singkat

- `src/content/topik/` — satu berkas YAML per topik (lihat `CONTENT_GUIDE.md`)
- `src/content/sumber.yaml` — metadata dokumen sumber; `src/lib/skema.ts` & `src/lib/validasi.ts` — aturan konten
- `sumber/` — PDF dokumen resmi + `INDEKS.md` (tidak ikut ke situs)
- `src/config/situs.ts` — nama situs & teks antarmuka (bukan konten medis)
- `src/styles/tokens.css` — warna, tipografi, spasi (kontras diuji otomatis)

## Offline (PWA)

- Service worker dibuat otomatis saat build oleh `integrasi/service-worker.mjs`: semua berkas di `dist/` (kecuali `sw.js` dan `404.html`) disimpan untuk offline. Versinya berupa hash isi build, jadi setiap perubahan konten menghasilkan versi baru.
- Strategi cache-first (hemat kuota saat sinyal lemah). Versi baru menunggu sampai pengguna memilih **Muat ulang**; pemasangan pertama tidak memuat ulang halaman.
- Halaman yang belum tersimpan saat offline diarahkan ke `/offline/`.
- Service worker hanya aktif di build produksi (`npm run build`), tidak di `npm run dev`.
- Ikon PNG dibuat dari desain SVG dengan `node scripts/buat-ikon.mjs` (hasilnya di-commit di `public/icons/`).

## Status tahap

- [x] Tahap 0 — Fondasi
- [x] Tahap 1 — Skema konten, sumber, 3 entri draf-AI, CONTENT_GUIDE.md
- [x] Tahap 2 — Halaman inti
- [x] Tahap 3 — Kartu interaktif & toggle nakes
- [x] Tahap 4 — Kuis, progres, lencana (progres & lencana hanya di perangkat, tanpa akun)
- [x] Tahap 5 — Kartu cetak & modul guru (`/cetak/`, `/guru/`)
- [x] Tahap 6 — PWA offline (service worker, manifest, ikon, halaman offline, pemberitahuan versi baru)
- [ ] Tahap 7 — Penyelesaian & deploy
