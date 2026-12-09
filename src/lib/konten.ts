/**
 * Satu-satunya pintu halaman untuk membaca konten. Memvalidasi seluruh konten
 * (build gagal bila ada galat) lalu menyaring sesuai mode publik/pratinjau.
 */
import { getCollection } from 'astro:content';
import { bolehTampil, validasiTopik, validasiUmum } from './validasi';
import type { Sumber } from './skema';

export const MODE_PRATINJAU = import.meta.env.PRATINJAU === '1' || process.env.PRATINJAU === '1';

let tervalidasi: Promise<void> | null = null;

async function petaSumber(): Promise<Map<string, Sumber>> {
  const s = await getCollection('sumber');
  return new Map(s.map((e) => [e.data.id, e.data]));
}

async function validasiSemua(): Promise<void> {
  const sumber = await petaSumber();
  const galat = [
    ...(await getCollection('topik')).flatMap((e) => validasiTopik(e.id, e.data, sumber)),
    ...(await getCollection('umum')).flatMap((e) => validasiUmum(e.id, e.data, sumber)),
  ];
  if (galat.length) {
    throw new Error(`Validasi konten gagal (${galat.length} masalah):\n  • ${galat.join('\n  • ')}`);
  }
}

function pastikanValid() {
  tervalidasi ??= validasiSemua();
  return tervalidasi;
}

export async function semuaTopik() {
  await pastikanValid();
  return (await getCollection('topik', (e) => bolehTampil(e.data.status, MODE_PRATINJAU)))
    .sort((a, b) => a.data.urutan - b.data.urutan || a.data.judul.localeCompare(b.data.judul, 'id'));
}

export async function infoUmum(id: string) {
  await pastikanValid();
  const e = (await getCollection('umum')).find((x) => x.id === id);
  return e && bolehTampil(e.data.status, MODE_PRATINJAU) ? e : undefined;
}

export async function sumberMap() {
  await pastikanValid();
  return petaSumber();
}

/** Dokumen sumber yang dirujuk oleh konten yang sedang tampil (sesuai mode publik/pratinjau). */
export async function sumberDipakai() {
  const peta = await sumberMap();
  const umum = await infoUmum('tanda-bahaya');
  const id = new Set<string>([
    ...(await semuaTopik()).flatMap((t) => t.data.kutipan.map((k) => k.dokumen)),
    ...(umum ? umum.data.kutipan.map((k) => k.dokumen) : []),
  ]);
  return [...id].map((x) => peta.get(x)!).filter(Boolean);
}
