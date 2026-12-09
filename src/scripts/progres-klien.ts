/**
 * Jembatan antara logika progres (murni) dan peramban: memuat/menyimpan progres,
 * memperbarui lencana, dan mengumumkan lencana baru lewat notifikasi aria-live.
 */
import { LENCANA, type IdLencana } from '../config/lencana';
import { baca, simpan } from './penyimpanan';
import { kosong, perbaruiLencana, rapikan, type Katalog, type Progres } from './progres';

export const KUNCI = 'progres';

export function bacaKatalog(): Katalog {
  try {
    const el = document.getElementById('katalog-progres');
    return el?.textContent ? (JSON.parse(el.textContent) as Katalog) : {};
  } catch {
    return {};
  }
}

export const muat = (): Progres => rapikan(baca<unknown>(KUNCI, kosong()));

/** Menyimpan perubahan, memberi lencana yang baru terpenuhi, dan mengumumkannya. */
export function perbarui(ubah: (p: Progres) => Progres, katalog = bacaKatalog()): Progres {
  const sebelum = muat();
  const sesudah = ubah(sebelum);
  const { progres, baru } = perbaruiLencana(sesudah, katalog, new Date().toISOString());
  if (progres !== sebelum) simpan(KUNCI, progres);
  if (baru.length) umumkanLencana(baru);
  return progres;
}

export function umumkanLencana(baru: IdLencana[]) {
  const wadah = document.getElementById('notifikasi');
  const teks = document.getElementById('notifikasi-teks');
  if (!wadah || !teks) return;
  const nama = baru.map((id) => {
    const l = LENCANA.find((x) => x.id === id)!;
    return `${l.ikon} ${l.nama}`;
  });
  const pesan = `Lencana baru: ${nama.join(', ')}`;
  teks.textContent = pesan;
  wadah.hidden = false;
  const langsung = document.getElementById('notifikasi-langsung');
  if (langsung) {
    langsung.textContent = '';
    setTimeout(() => (langsung.textContent = pesan), 50);
  }
}

export function pasangNotifikasi() {
  const wadah = document.getElementById('notifikasi');
  wadah?.querySelector('[data-tutup]')?.addEventListener('click', () => {
    wadah.hidden = true;
  });
}
