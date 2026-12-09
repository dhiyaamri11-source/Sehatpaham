/**
 * Tata letak kartu cetak: kartu remi 63 × 88 mm, 3 × 3 per A4 potret.
 * Sisi belakang dicerminkan per baris agar pas saat dicetak bolak-balik
 * (balik pada sisi panjang) atau saat dua lembar ditempel punggung-ke-punggung.
 */
import type { Klaim, Kutipan, Sumber } from './skema';

export const KARTU = { lebarMm: 63, tinggiMm: 88 } as const;
export const KERTAS = { lebarMm: 210, tinggiMm: 297 } as const;
export const KOLOM = 3;
export const BARIS = 3;
export const PER_LEMBAR = KOLOM * BARIS;

export function bagiLembar<T>(item: T[], per = PER_LEMBAR): T[][] {
  const hasil: T[][] = [];
  for (let i = 0; i < item.length; i += per) hasil.push(item.slice(i, i + per));
  return hasil;
}

/** Posisi (mulai 1, untuk CSS grid) kartu ke-i pada satu lembar. */
export function posisi(i: number, sisi: 'depan' | 'belakang') {
  const baris = Math.floor(i / KOLOM) + 1;
  const kolom = i % KOLOM;
  return { baris, kolom: (sisi === 'depan' ? kolom : KOLOM - 1 - kolom) + 1 };
}

/** "Permenkes 28/2021 hlm. 3, 6; Buku KIA 2024 hlm. 88" dari dasar penjelasan masyarakat. */
export function rujukanKlaim(klaim: Klaim, kutipan: Kutipan[], sumber: Map<string, Sumber>): string {
  const peta = new Map(kutipan.map((k) => [k.id, k]));
  const perDok = new Map<string, string[]>();
  for (const p of klaim.masyarakat.penjelasan) {
    for (const id of p.dasar) {
      const k = peta.get(id);
      if (!k) continue;
      const hlm = perDok.get(k.dokumen) ?? [];
      if (!hlm.includes(k.halaman)) hlm.push(k.halaman);
      perDok.set(k.dokumen, hlm);
    }
  }
  return [...perDok.entries()]
    .map(([dok, hlm]) => {
      const angka = hlm.filter((h) => /^\d/.test(h));
      const lain = hlm.filter((h) => !/^\d/.test(h));
      const bagian = [angka.length ? `hlm. ${angka.join(', ')}` : '', ...lain].filter(Boolean);
      return `${sumber.get(dok)?.singkatan ?? dok}${bagian.length ? `, ${bagian.join(', ')}` : ''}`;
    })
    .join('; ');
}
