import type { KartuCetak } from '../components/LembarKartu.astro';
import { rujukanKlaim } from './cetak';
import { semuaTopik, sumberMap } from './konten';
import { tautan } from './tautan';

type EntriTopik = Awaited<ReturnType<typeof semuaTopik>>[number];

/** Kartu cetak untuk topik-topik yang diberikan, dengan URL halaman topik tanpa skema. */
export async function kartuUntuk(topik: EntriTopik[], situs: URL | undefined): Promise<KartuCetak[]> {
  const sumber = await sumberMap();
  return topik.flatMap((t) =>
    t.data.klaim.map((k, i) => ({
      topik: t.id,
      judulTopik: t.data.judul,
      status: t.data.status,
      klaim: k,
      rujukan: rujukanKlaim(k, t.data.kutipan, sumber),
      url: new URL(tautan(`/topik/${t.id}/`), situs ?? 'https://example.org').href.replace(/^https?:\/\//, ''),
      nomor: i + 1,
      total: t.data.klaim.length,
    })),
  );
}
