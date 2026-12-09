/**
 * Pengaturan antarmuka situs. Teks di sini BUKAN konten medis.
 * Konten medis (termasuk tanda bahaya & nomor darurat) disimpan di src/content/ dan
 * wajib bersumber dokumen resmi (lihat CONTENT_GUIDE.md).
 */
export const situs = {
  nama: 'SehatPaham',
  slogan: 'Belajar kesehatan yang valid, dekat, dan mudah diterapkan.',
  deskripsi:
    'Platform belajar kesehatan berbasis dokumen resmi Indonesia. Untuk edukasi, bukan alat diagnosis.',
  bahasa: 'id',
  disclaimerSingkat:
    'Informasi di sini untuk edukasi dan tidak menggantikan pemeriksaan oleh tenaga kesehatan. ' +
    'Situs ini tidak memberikan diagnosis maupun dosis obat.',
  navigasi: [
    { label: 'Beranda', href: '/' },
    { label: 'Topik', href: '/topik/' },
    { label: 'Progres', href: '/progres/' },
    { label: 'Untuk Guru', href: '/guru/' },
    { label: 'Tentang', href: '/tentang/' },
  ],
} as const;
