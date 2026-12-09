import type { Katalog } from '../scripts/progres';
import { semuaTopik } from './konten';

/** Katalog progres untuk klien: hanya topik yang tampil di build ini (publik: terbit saja). */
export async function katalogProgres(): Promise<Katalog> {
  const k: Katalog = {};
  for (const t of await semuaTopik()) {
    k[t.id] = { judul: t.data.judul, kartu: t.data.klaim.map((x) => x.id), soal: t.data.kuis.length };
  }
  return k;
}

/** JSON yang aman ditanam di <script type="application/json">. */
export const jsonAman = (x: unknown) => JSON.stringify(x).replace(/</g, '\\u003c');
