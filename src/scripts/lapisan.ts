/**
 * Tab lapisan pembaca. Urutan prioritas: ?lapisan= di URL → pilihan tersimpan → "masyarakat".
 * Keyboard mengikuti pola ARIA tabs: ←/→ pindah tab, Home/End ke ujung.
 */
import { baca, simpan } from './penyimpanan';

export type Lapisan = 'masyarakat' | 'nakes';
const KUNCI = 'lapisan';
const sah = (x: unknown): x is Lapisan => x === 'masyarakat' || x === 'nakes';

export function lapisanAwal(search: string, tersimpan: unknown): Lapisan {
  const q = new URLSearchParams(search).get('lapisan');
  if (sah(q)) return q;
  return sah(tersimpan) ? tersimpan : 'masyarakat';
}

export function pasangLapisan(): void {
  const akar = document.querySelector<HTMLElement>('[data-lapisan]');
  if (!akar || akar.dataset.terpasang) return;
  akar.dataset.terpasang = '1';
  const tab = [...akar.querySelectorAll<HTMLButtonElement>('[role="tab"]')];

  const pilih = (l: Lapisan, fokus = false, ingat = true) => {
    for (const t of tab) {
      const aktif = t.dataset.tab === l;
      t.setAttribute('aria-selected', String(aktif));
      t.tabIndex = aktif ? 0 : -1;
      if (aktif && fokus) t.focus();
    }
    akar.querySelectorAll<HTMLElement>('[role="tabpanel"]').forEach((p) => (p.hidden = p.dataset.panel !== l));
    document.documentElement.dataset.lapisan = l;
    if (ingat) simpan(KUNCI, l);
  };

  tab.forEach((t, i) => {
    t.addEventListener('click', () => pilih(t.dataset.tab as Lapisan));
    t.addEventListener('keydown', (e) => {
      const ke = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tab.length - 1 }[e.key];
      if (ke === undefined) return;
      e.preventDefault();
      pilih(tab[(ke + tab.length) % tab.length]!.dataset.tab as Lapisan, true);
    });
  });

  pilih(lapisanAwal(location.search, baca<unknown>(KUNCI, null)), false, new URLSearchParams(location.search).has('lapisan'));
}
