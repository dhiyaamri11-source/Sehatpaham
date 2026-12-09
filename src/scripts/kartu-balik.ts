/**
 * Interaksi kartu mitos/fakta: tombol (Enter/Spasi), ketuk sisi depan, atau geser horizontal.
 * Animasi dua fase (putar keluar → ganti sisi → putar masuk); langsung tanpa animasi
 * bila pengguna memilih "kurangi gerakan".
 */
const AMBANG_GESER = 50; // px

export type DetailBalik = { topik: string; klaim: string; terbalik: boolean };

function kurangiGerak(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function balik(kartu: HTMLElement, pindahFokus: boolean) {
  // Permintaan saat animasi berjalan tidak dibuang: disimpan lalu dijalankan setelah animasi selesai.
  if (kartu.dataset.sibuk === '1') {
    kartu.dataset.antre = pindahFokus ? 'fokus' : '1';
    return;
  }
  const keBelakang = !kartu.classList.contains('kartu--terbalik');

  const ganti = () => {
    kartu.classList.toggle('kartu--terbalik', keBelakang);
    kartu.querySelectorAll<HTMLButtonElement>('[data-balik]').forEach((b) => {
      const diDepan = b.closest('[data-sisi]')?.getAttribute('data-sisi') === 'depan';
      b.setAttribute('aria-expanded', String(diDepan ? keBelakang : !keBelakang));
    });
    if (pindahFokus) {
      const tujuan = keBelakang
        ? kartu.querySelector<HTMLElement>('[data-sisi="belakang"]')
        : kartu.querySelector<HTMLElement>('[data-sisi="depan"] [data-balik]');
      tujuan?.focus({ preventScroll: false });
    }
    kartu.dispatchEvent(
      new CustomEvent<DetailBalik>('kartu:dibalik', {
        bubbles: true,
        detail: { topik: kartu.dataset.topik ?? '', klaim: kartu.dataset.kartu ?? '', terbalik: keBelakang },
      }),
    );
  };

  if (kurangiGerak()) return ganti();

  kartu.dataset.sibuk = '1';
  const putar = kartu.querySelector<HTMLElement>('.kartu__putar')!;
  const durasi = 160;
  putar.style.transitionDuration = `${durasi}ms`;
  kartu.classList.add('kartu--berputar');
  window.setTimeout(() => {
    ganti();
    kartu.classList.remove('kartu--berputar');
    window.setTimeout(() => {
      putar.style.transitionDuration = '';
      delete kartu.dataset.sibuk;
      const antre = kartu.dataset.antre;
      if (antre) {
        delete kartu.dataset.antre;
        balik(kartu, antre === 'fokus');
      }
    }, durasi);
  }, durasi);
}

export function pasangKartu(): void {
  document.querySelectorAll<HTMLElement>('[data-kartu]:not([data-terpasang])').forEach((kartu) => {
    kartu.dataset.terpasang = '1';

    kartu.querySelectorAll<HTMLButtonElement>('[data-balik]').forEach((b) =>
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        balik(kartu, true);
      }),
    );

    // Ketuk di mana saja pada sisi depan.
    kartu.querySelector('[data-sisi="depan"]')?.addEventListener('click', () => balik(kartu, false));

    // Geser horizontal (sentuh/pena/mouse). Gulir vertikal tetap normal (touch-action: pan-y).
    let x0 = 0, y0 = 0, aktif = false;
    kartu.addEventListener('pointerdown', (e) => {
      if ((e.target as HTMLElement).closest('a, button')) return;
      aktif = true; x0 = e.clientX; y0 = e.clientY;
    });
    kartu.addEventListener('pointerup', (e) => {
      if (!aktif) return;
      aktif = false;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      if (Math.abs(dx) > AMBANG_GESER && Math.abs(dx) > Math.abs(dy) * 1.5) {
        // Cegah "klik" susulan pada sisi depan agar kartu tidak terbalik dua kali.
        kartu.addEventListener('click', (ev) => ev.stopPropagation(), { capture: true, once: true });
        balik(kartu, false);
      }
    });
    kartu.addEventListener('pointercancel', () => (aktif = false));
  });
}
