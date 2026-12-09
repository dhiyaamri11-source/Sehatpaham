/**
 * Logika progres belajar — fungsi murni (tanpa DOM), dites di tests/unit/progres.test.ts.
 * Disimpan di localStorage lewat penyimpanan.ts dengan kunci "progres".
 */
import { AMBANG_LULUS, LENCANA, type IdLencana } from '../config/lencana';

export const VERSI = 1;

export interface ProgresTopik {
  kartuDibalik: string[];
  kuis?: { skorTerbaik: number; total: number; percobaan: number; terakhir: string };
}
export interface Progres {
  versi: number;
  topik: Record<string, ProgresTopik>;
  lencana: Partial<Record<IdLencana, string>>; // id → waktu ISO diperoleh
}
/** Katalog dari build: topik yang tersedia, id kartunya, dan jumlah soal. */
export type Katalog = Record<string, { judul: string; kartu: string[]; soal: number }>;

export const kosong = (): Progres => ({ versi: VERSI, topik: {}, lencana: {} });

/** Membersihkan data dari penyimpanan (bisa rusak, versi lama, atau diubah tangan). */
export function rapikan(data: unknown): Progres {
  if (!data || typeof data !== 'object') return kosong();
  const d = data as Partial<Progres>;
  if (d.versi !== VERSI) return kosong();
  const hasil = kosong();
  for (const [id, t] of Object.entries(d.topik ?? {})) {
    if (!t || typeof t !== 'object') continue;
    const kartu = Array.isArray(t.kartuDibalik) ? [...new Set(t.kartuDibalik.filter((x) => typeof x === 'string'))] : [];
    const k = t.kuis;
    const kuisSah = k && Number.isFinite(k.skorTerbaik) && Number.isFinite(k.total) && k.total > 0 && k.skorTerbaik >= 0 && k.skorTerbaik <= k.total;
    hasil.topik[id] = { kartuDibalik: kartu, ...(kuisSah ? { kuis: { skorTerbaik: k.skorTerbaik, total: k.total, percobaan: Math.max(1, k.percobaan | 0), terakhir: String(k.terakhir) } } : {}) };
  }
  const idSah = new Set<string>(LENCANA.map((l) => l.id));
  for (const [id, w] of Object.entries(d.lencana ?? {})) if (idSah.has(id) && typeof w === 'string') hasil.lencana[id as IdLencana] = w;
  return hasil;
}

const ambil = (p: Progres, id: string): ProgresTopik => p.topik[id] ?? { kartuDibalik: [] };

export function catatKartu(p: Progres, topik: string, klaim: string): Progres {
  const t = ambil(p, topik);
  if (t.kartuDibalik.includes(klaim)) return p;
  return { ...p, topik: { ...p.topik, [topik]: { ...t, kartuDibalik: [...t.kartuDibalik, klaim] } } };
}

export function catatKuis(p: Progres, topik: string, benar: number, total: number, waktu: string): Progres {
  const t = ambil(p, topik);
  const lama = t.kuis;
  const kuis = {
    skorTerbaik: Math.max(benar, lama?.skorTerbaik ?? 0),
    total,
    percobaan: (lama?.percobaan ?? 0) + 1,
    terakhir: waktu,
  };
  return { ...p, topik: { ...p.topik, [topik]: { ...t, kuis } } };
}

export const lulus = (t?: ProgresTopik) => !!t?.kuis && t.kuis.skorTerbaik / t.kuis.total >= AMBANG_LULUS - 1e-9;

export function semuaKartuDibalik(t: ProgresTopik | undefined, kartu: string[]): boolean {
  return kartu.length > 0 && kartu.every((k) => t?.kartuDibalik.includes(k));
}

export function topikSelesai(p: Progres, katalog: Katalog, id: string): boolean {
  const k = katalog[id];
  return !!k && semuaKartuDibalik(p.topik[id], k.kartu) && lulus(p.topik[id]);
}

/** Mengembalikan progres dengan lencana baru (bila ada) beserta daftar lencana yang baru diperoleh. */
export function perbaruiLencana(p: Progres, katalog: Katalog, waktu: string): { progres: Progres; baru: IdLencana[] } {
  const id = Object.keys(katalog);
  const selesai = id.filter((x) => topikSelesai(p, katalog, x)).length;
  const syarat: Record<IdLencana, boolean> = {
    'pembaca-teliti': id.some((x) => semuaKartuDibalik(p.topik[x], katalog[x]!.kartu)),
    'lulus-kuis': id.some((x) => lulus(p.topik[x])),
    penjelajah: selesai >= Math.min(3, id.length) && id.length > 0,
    tuntas: id.length > 0 && selesai === id.length,
  };
  const baru = (Object.keys(syarat) as IdLencana[]).filter((l) => syarat[l] && !p.lencana[l]);
  if (!baru.length) return { progres: p, baru };
  const lencana = { ...p.lencana };
  for (const l of baru) lencana[l] = waktu;
  return { progres: { ...p, lencana }, baru };
}
