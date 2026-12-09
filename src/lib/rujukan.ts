import type { Kutipan, Sumber } from './skema';

export interface RujukanBernomor {
  nomor: number;
  kutipan: Kutipan;
  sumber: Sumber;
}

/**
 * Memberi nomor urut pada kutipan sesuai urutan kemunculan pertamanya di halaman,
 * sehingga penanda [1], [2], … di teks urut dari atas ke bawah.
 */
export function nomoriRujukan(urutanDasar: string[], kutipan: Kutipan[], sumber: Map<string, Sumber>) {
  const peta = new Map(kutipan.map((k) => [k.id, k]));
  const nomor = new Map<string, number>();
  for (const id of urutanDasar) if (peta.has(id) && !nomor.has(id)) nomor.set(id, nomor.size + 1);
  // Kutipan yang tidak dirujuk teks mana pun tetap dicantumkan di akhir.
  for (const k of kutipan) if (!nomor.has(k.id)) nomor.set(k.id, nomor.size + 1);

  const daftar: RujukanBernomor[] = [...nomor.entries()]
    .map(([id, n]) => ({ nomor: n, kutipan: peta.get(id)!, sumber: sumber.get(peta.get(id)!.dokumen)! }))
    .sort((a, b) => a.nomor - b.nomor);
  return { nomor, daftar };
}

/** "Permenkes Nomor 28 Tahun 2021" — label ringkas dokumen untuk pembaca awam. */
export function labelSumberSingkat(s: Sumber): string {
  return `${s.judul} (${s.instansi}, ${s.tahun})`;
}

import type { Topik } from './skema';

/** Urutan kemunculan id kutipan di halaman topik (masyarakat → tanda bahaya → nakes). */
export function urutanDasarTopik(t: Topik): string[] {
  const urut: string[] = [];
  for (const k of t.klaim) {
    for (const p of [...k.masyarakat.penjelasan, ...k.masyarakat.tips, ...k.masyarakat.kapanKeFaskes]) urut.push(...p.dasar);
  }
  for (const p of t.tandaBahaya) urut.push(...p.dasar);
  for (const k of t.klaim) {
    for (const p of [...k.nakes.ringkasanKlinis, ...k.nakes.poinUntukPasien]) urut.push(...p.dasar);
  }
  return urut;
}
