/** Teks antarmuka modul guru (bukan konten medis). */
export const JENJANG = { sd: 'SD', smp: 'SMP', sma: 'SMA/SMK' } as const;
export type Jenjang = keyof typeof JENJANG;

export const CATATAN_GURU = [
  'Jangan meminta siswa menceritakan kondisi kesehatan pribadi atau keluarganya di depan kelas.',
  'Pertanyaan tentang kondisi kesehatan pribadi diarahkan ke tenaga kesehatan (UKS, puskesmas, atau fasilitas kesehatan terdekat).',
  'Bahas mitos tanpa menyalahkan atau menertawakan orang yang pernah memercayainya.',
  'Situs dan kartu ini untuk edukasi; tidak untuk mendiagnosis atau menentukan obat.',
];
