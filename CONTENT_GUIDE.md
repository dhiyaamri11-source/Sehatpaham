# Panduan Konten SehatPaham

Panduan ini untuk siapa pun yang menambah atau memperbaiki konten. **Anda tidak perlu menyentuh kode.**
Semua konten berupa berkas YAML di `src/content/`.

> **Prinsip utama**
> 1. Setiap pernyataan medis punya **dasar kutipan** dari dokumen resmi Indonesia.
> 2. Lapisan masyarakat dan lapisan tenaga kesehatan berasal dari **entri yang sama** sehingga tidak pernah kontradiktif.
> 3. Situs ini **bukan alat diagnosis**: tidak ada pemeriksa gejala, kalkulator diagnosis, atau dosis obat untuk masyarakat.
> 4. Nada bahasa netral dan tidak menyalahkan masyarakat maupun tenaga kesehatan.

---

## 1. Peta berkas

| Berkas | Isi |
|---|---|
| `sumber/*.pdf`, `sumber/*.html` | Dokumen asli yang diunduh dari domain resmi. Tidak ikut ke situs. |
| `sumber/INDEKS.md` | Daftar dokumen untuk dibaca manusia: judul, nomor, tahun, URL asal, tanggal unduh. |
| `src/content/sumber.yaml` | Metadata dokumen yang sama, dalam bentuk data yang dibaca situs. |
| `src/content/topik/<id>.yaml` | **Satu berkas = satu topik.** Nama berkas menjadi alamat halaman (`/topik/<id>/`). |
| `src/content/umum/tanda-bahaya.yaml` | Tanda bahaya umum dan nomor darurat yang ditautkan dari setiap halaman. |
| `src/templat/topik-baru.yaml` | Templat kosong untuk disalin. |

---

## 2. Aturan sumber

**Sumber yang boleh dipakai.** Hanya dokumen resmi yang berlaku di Indonesia:

- Undang-Undang dan Peraturan Pemerintah
- Permenkes
- KMK/PNPK
- pedoman program Kemenkes
- Buku KIA
- pedoman organisasi profesi (IDAI, PAPDI, dll.), hanya bila PNPK tidak ada

**Sumber yang dilarang:** blog, berita, Wikipedia, majalah, atau ringkasan AI.

**Urutan mencari sumber:**

1. PDF yang sudah ada di folder `sumber/`.
2. Bila tidak ada, cari dari domain resmi, misalnya:
   - `kemkes.go.id` dan subdomainnya
   - `jdih.kemkes.go.id`
   - `peraturan.go.id`
   - `idai.or.id`
   - situs resmi organisasi profesi

   **Unduh dulu ke `sumber/`, baru baca.**

**Hierarki sumber.** Field `jenis` di `sumber.yaml` menentukan hierarki (angka kecil = lebih tinggi):

| Jenis | Hierarki |
|---|---|
| `undang-undang` | 1 |
| `peraturan-pemerintah` | 2 |
| `permenkes` | 3 |
| `kmk-pnpk` | 4 |
| `pedoman-program-kemenkes`, `buku-kia` | 5 |
| `pedoman-organisasi-profesi` | 6 |
| `publikasi-organisasi-profesi` (artikel edukasi, bukan pedoman) | 7 |

### Menambah dokumen sumber

1. Simpan berkas di `sumber/`, misalnya `sumber/kmk-xxxx-2024.pdf`.
2. Tambahkan satu baris ke tabel di `sumber/INDEKS.md`.
3. Tambahkan entri ke `src/content/sumber.yaml`:

```yaml
- id: kmk-xxxx-2024                # huruf kecil, angka, tanda hubung
  jenis: kmk-pnpk                  # lihat tabel hierarki
  judul: Keputusan Menteri Kesehatan tentang …
  singkatan: KMK xxxx/2024           # nama pendek di daftar rujukan (maks. 40 karakter)
  nomor: HK.01.07/MENKES/xxxx/2024 # persis seperti di dokumen
  tahun: 2024
  instansi: Kementerian Kesehatan Republik Indonesia
  url: https://…                   # URL asal unduhan
  tanggalUnduh: 2026-12-09
  berkas: kmk-xxxx-2024.pdf
  statusBerlaku: Ditetapkan …; diundangkan …
  catatan: opsional
```

> Bila nomor, tahun, tanggal, atau status berlaku **tidak bisa dipastikan dari dokumen**, tulis
> `[TIDAK DITEMUKAN — PERLU CEK MANUAL]`. **Jangan menebak.**

---

## 3. Struktur satu topik

Contoh lengkapnya ada di `src/content/topik/demam-anak.yaml`.

```yaml
judul: Demam pada Anak
ringkasan: Kalimat singkat untuk daftar topik (maks. 200 karakter)
kategori: anak               # anak | imunisasi | obat   (daftar ada di src/lib/skema.ts → KATEGORI)
urutan: 10                   # urutan tampil di daftar topik

status: draf-AI              # draf-AI → diverifikasi → terbit   (lihat §5)
disusun: { oleh: …, tanggal: 2026-12-09 }
peninjauan:                  # wajib mulai status "diverifikasi"
  ditinjauOleh:
    - { nama: dr. …, kredensial: Dokter Spesialis Anak }
  tanggalTinjau: 2026-12-20
  tinjauUlangBulan: 12       # setelah lewat → label "Perlu ditinjau ulang"

kutipan: [ … ]               # §3.1
konflik: [ … ]               # §3.2
klaim: [ … ]                 # §3.3 — satu klaim = satu kartu mitos/fakta
tandaBahaya: [ … ]           # minimal 1
kuis: [ … ]                  # minimal 3 soal
modulGuru: { sd: …, smp: …, sma: … }   # opsional per jenjang
```

### 3.1 `kutipan` — bukti dari dokumen

```yaml
kutipan:
  - id: kia-selimut                 # dipakai sebagai "dasar" oleh pernyataan
    dokumen: buku-kia-2024          # id di src/content/sumber.yaml
    halaman: "88"                   # nomor halaman TERCETAK; untuk situs web: "halaman web"
    halamanPdf: 46                  # urutan lembar di berkas PDF; null untuk halaman web
    bagian: Perawatan Anak Sakit — Demam   # pasal / bab / judul bagian
    kutipan: Jangan diselimuti atau diberi baju tebal.
```

- Kutipan disalin **persis** dari dokumen, **maksimal 1–2 kalimat**.
- `halamanPdf` bisa berbeda dari `halaman`. Contohnya, Buku KIA disimpan sebagai bentang dua halaman per lembar PDF.
- Untuk mencari halaman sebuah kutipan:

  ```bash
  node scripts/cari-kutipan.mjs sumber/buku-kia-2024.pdf "Jangan diselimuti atau diberi baju tebal."
  # → halamanPdf=46  penanda-halaman-tercetak=[88, 89]
  ```

### 3.2 `konflik` — bila dua sumber bertentangan

```yaml
konflik:
  - uraian: "[KONFLIK SUMBER] Dokumen A menyatakan …, dokumen B menyatakan …"
    dokumen: [dokumen-a, dokumen-b]
    diutamakan: dokumen-a              # lebih baru & lebih tinggi hierarkinya
    alasan: Permenkes (hierarki 3) dan lebih baru (2026) daripada artikel (2014)
    keputusanPeninjau: …               # WAJIB diisi peninjau sebelum "terbit"
```

Kedua sumber tetap ditampilkan di halaman. Pada pernyataan yang terdampak, cantumkan kutipan dari **kedua** dokumen di `dasar`.

### 3.3 `klaim` — satu kartu mitos/fakta, dua lapisan pembaca

Setiap pernyataan medis ditulis sebagai `{ teks, dasar }`. `dasar` berisi id kutipan dan **wajib** diisi.

```yaml
klaim:
  - id: selimut-tebal
    pernyataan: Anak yang demam sebaiknya diselimuti tebal …   # sisi depan kartu
    status: mitos                                  # mitos | fakta | sebagian-benar
    ringkasKartu: …                                # sisi belakang kartu cetak, maks. 220 karakter
    masyarakat:                                    # LAPISAN MASYARAKAT
      penjelasan:    [ { teks: …, dasar: [kia-selimut] } ]
      tips:          [ { teks: …, dasar: [kia-minum] } ]
      kapanKeFaskes: [ { teks: …, dasar: [kia-faskes-2-hari] } ]
    nakes:                                         # LAPISAN TENAGA KESEHATAN
      ringkasanKlinis: [ { teks: …, dasar: [ … ] } ]
      poinUntukPasien: [ { teks: …, dasar: [ … ] } ]
      catatanKomunikasi: Saran nada/cara menyampaikan (bukan klaim medis; tanpa dasar)
```

Aturan menulis:

- **Lapisan masyarakat:**
  - Bahasa sederhana, kalimat pendek, langsung bisa diterapkan.
  - **Tanpa dosis obat, tanpa diagnosis.**
  - Rujuk ke tenaga kesehatan atau faskes, jangan ke pengobatan mandiri.
- **Lapisan nakes:**
  - Boleh menyebut pasal dan istilah klinis.
  - `poinUntukPasien` harus sejalan dengan lapisan masyarakat dan memakai `dasar` yang sama.
- **Nada:**
  - Tidak memakai kata yang menyalahkan, seperti "bodoh", "termakan hoaks", atau "dokter tidak peduli".
  - Akui niat baik di balik kebiasaan yang keliru.
- **Jangan menambah klaim yang tidak ada di sumber.** Kalau sebuah anjuran penting tetapi sumbernya belum ditemukan, tulis anjurannya disertai `[TIDAK DITEMUKAN — PERLU CEK MANUAL]` (lihat contoh di `antibiotik.yaml` → `tandaBahaya`).

### 3.4 `kuis` dan `modulGuru`

```yaml
kuis:
  - id: q1
    pertanyaan: …
    pilihan: [A, B, C]          # 2–5 pilihan
    jawabanBenar: 1             # indeks, mulai dari 0
    pembahasan: …
    klaimTerkait: selimut-tebal # id klaim di atas

modulGuru:
  sd:
    durasiMenit: 20             # 15–30 menit
    tujuanBelajar: [ … ]
    bahan: [ … ]
    aktivitas:                  # jumlah menit harus sama dengan durasiMenit
      - { menit: 5, langkah: … }
    pertanyaanDiskusi: [ … ]
```

Fakta medis di kuis dan modul guru harus berasal dari klaim di topik yang sama.

**Di mana teks ini tampil:**

- `ringkasKartu` dicetak di sisi belakang kartu (`/cetak/<id>/`) dan di bagian "Bekal guru" pada modul. Sebut dokumennya di kalimat (mis. "Permenkes 28/2021 — …"). Daftar rujukan di kartu diambil otomatis dari `dasar` pada `masyarakat.penjelasan`.
- Pembahasan kuis tidak punya nomor rujukan sendiri. Pembaca diarahkan ke kartu `klaimTerkait`, jadi peninjau wajib memastikan pembahasan sesuai isi kartu tersebut.
- Kartu cetak dan modul dari konten yang belum `terbit` diberi label "DRAF — belum ditinjau" dan hanya ada di build pratinjau.
- Setelah mengubah teks kartu, jalankan `npm run test:e2e`: tes akan gagal bila teks terlalu panjang dan terpotong di kartu 63 × 88 mm.

---

**Lembar tinjauan cetak:** `npm run lembar-tinjauan` membuat `tinjauan/lembar-tinjauan.pdf`, berisi setiap kalimat berdampingan dengan kutipan, halaman, hasil cek otomatis, dan kolom penilaian untuk peninjau.

---

## 4. Langkah menambah topik baru

1. Salin `src/templat/topik-baru.yaml` ke `src/content/topik/<id-topik>.yaml`.
2. Pastikan semua dokumen yang dirujuk sudah ada di `sumber/`, `sumber/INDEKS.md`, dan `src/content/sumber.yaml`.
3. Isi `kutipan` terlebih dahulu, lalu tulis `klaim` yang setiap pernyataannya menunjuk ke kutipan tersebut.
4. Jalankan pemeriksaan:

   ```bash
   npm run cek-konten        # kutipan benar-benar ada di halaman yang disebut (butuh poppler-utils)
   npm run test              # skema & aturan konten
   npm run dev:pratinjau     # lihat hasilnya di http://localhost:4321 (semua status tampil)
   ```

5. Minta tenaga kesehatan meninjau, lalu naikkan status (§5).

---

## 5. Alur status: `draf-AI` → `diverifikasi` → `terbit`

| Status | Arti | Tampil di versi publik? | Syarat (diperiksa otomatis saat build) |
|---|---|---|---|
| `draf-AI` | Disusun asisten AI, belum ditinjau | Tidak | Lolos skema; semua rujukan silang valid |
| `diverifikasi` | Sudah dicek tenaga kesehatan terhadap dokumen | Tidak | + ada `peninjauan`; **tidak ada** penanda `[TIDAK DITEMUKAN …]` di entri **maupun** di metadata dokumen yang dirujuk |
| `terbit` | Disetujui untuk publik | **Ya** | + setiap `konflik` punya `keputusanPeninjau` |

Ada dua perintah build:

| Perintah | Isi situs | Kegunaan |
|---|---|---|
| `npm run build` | **Versi publik**, hanya status `terbit` | Untuk dideploy |
| `npm run build:pratinjau` | Semua status, dengan banner status | Untuk peninjauan dan demo |

Daftar periksa peninjau sebelum menaikkan status:

- [ ] Setiap `kutipan` dicocokkan dengan PDF asli: teks persis, halaman tercetak benar.
- [ ] Nomor regulasi, tahun, dan status berlaku di `sumber.yaml` sudah dipastikan, dan tidak ada lagi penanda `[TIDAK DITEMUKAN …]`.
- [ ] Dokumen masih berlaku dan belum dicabut atau diganti.
- [ ] Lapisan masyarakat tidak memuat dosis, diagnosis, atau anjuran pengobatan mandiri.
- [ ] `poinUntukPasien` (nakes) sejalan dengan penjelasan masyarakat.
- [ ] Nada netral, tidak menyalahkan.
- [ ] Konflik sumber (bila ada) sudah diputuskan dan dicatat di `keputusanPeninjau`.
- [ ] Isi `peninjauan` (nama, kredensial, tanggal).

---

## 6. Tanda bahaya umum dan nomor darurat

`src/content/umum/tanda-bahaya.yaml` ditautkan dari setiap halaman. Strukturnya:

- `kelompok`: berisi `judul`, `pengantar` opsional, dan `butir` berupa `{ teks, dasar }`.
- `nomorDarurat`: berisi `{ nomor, layanan, dasar }`.

Aturan status dan kutipannya sama dengan topik. Kelompok yang belum ada sumbernya (saat ini: remaja dan dewasa) ditandai `[TIDAK DITEMUKAN — PERLU CEK MANUAL]`.

---

## 7. Apa yang diperiksa otomatis

| Pemeriksaan | Kapan | Akibat bila gagal |
|---|---|---|
| Skema (field wajib, panjang teks, status, jumlah soal, dll.) | `npm run build`, `npm run check` | Build gagal |
| Rujukan silang (dasar → kutipan → dokumen; soal → klaim; menit modul) | `npm run build`, `npm run test` | Build gagal |
| Aturan status (§5) | `npm run build`, `npm run test` | Build gagal |
| Kutipan ada di halaman PDF yang dinyatakan | `npm run cek-konten` | Galat (kode keluar 1) |
| Pola mirip dosis di lapisan masyarakat | `npm run cek-konten` | Peringatan |
| Jumlah penanda `[TIDAK DITEMUKAN …]` / `[KONFLIK SUMBER]` | `npm run cek-konten` | Peringatan |

> `cek-konten` memerlukan `pdftotext`. Pemasangan:
> - Ubuntu/Debian: `sudo apt install poppler-utils`
> - macOS: `brew install poppler`
> - Windows: poppler for Windows
