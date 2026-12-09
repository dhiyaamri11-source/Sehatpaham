/** Definisi lencana (teks antarmuka, bukan konten medis). */
export const AMBANG_LULUS = 0.8; // skor kuis ≥ 80%

export const LENCANA = [
  { id: 'pembaca-teliti', nama: 'Pembaca Teliti', syarat: 'Membalik semua kartu dalam satu topik.', ikon: '📖' },
  { id: 'lulus-kuis', nama: 'Lulus Kuis', syarat: 'Mendapat skor minimal 80% pada kuis satu topik.', ikon: '✅' },
  { id: 'penjelajah', nama: 'Penjelajah', syarat: 'Menyelesaikan 3 topik (semua kartu dibalik dan kuis lulus).', ikon: '🧭' },
  { id: 'tuntas', nama: 'Tuntas', syarat: 'Menyelesaikan semua topik yang tersedia.', ikon: '🏆' },
] as const;

export type IdLencana = (typeof LENCANA)[number]['id'];
