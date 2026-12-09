/**
 * Kuis satu soal per layar. Pilihan berupa tombol; setelah dipilih, semua pilihan
 * dikunci, hasil ditulis dengan teks (bukan hanya warna), lalu fokus pindah ke umpan balik.
 */
import { AMBANG_LULUS } from '../config/lencana';
import { catatKuis } from './progres';
import { perbarui } from './progres-klien';
import { tersedia } from './penyimpanan';

export function pasangKuis() {
  const kuis = document.querySelector<HTMLElement>('[data-kuis]');
  if (!kuis) return;
  const topik = kuis.dataset.kuis!;
  const soal = [...kuis.querySelectorAll<HTMLElement>('[data-soal]')];
  const posisi = kuis.querySelector<HTMLElement>('[data-posisi]')!;
  const hasil = kuis.querySelector<HTMLElement>('[data-hasil-akhir]')!;
  let indeks = 0;
  let benar = 0;

  const tampilkan = (i: number) => {
    indeks = i;
    soal.forEach((s, j) => (s.hidden = j !== i));
    hasil.hidden = true;
    posisi.textContent = `Soal ${i + 1} dari ${soal.length}`;
  };

  const setel = (s: HTMLElement) => {
    s.querySelectorAll<HTMLButtonElement>('[data-pilihan]').forEach((b) => {
      b.removeAttribute('aria-disabled');
      b.classList.remove('benar', 'salah');
      b.querySelector('[data-tanda]')!.textContent = '';
    });
    s.querySelector<HTMLElement>('[data-umpan]')!.hidden = true;
  };

  const selesai = () => {
    soal.forEach((s) => (s.hidden = true));
    posisi.textContent = '';
    const total = soal.length;
    const persen = Math.round((benar / total) * 100);
    const lulus = benar / total >= AMBANG_LULUS - 1e-9;
    hasil.querySelector('[data-skor]')!.textContent = `${benar} dari ${total} benar (${persen}%)`;
    hasil.querySelector('[data-pesan]')!.textContent = lulus
      ? 'Selamat, kamu lulus kuis topik ini!'
      : `Belum mencapai ${Math.round(AMBANG_LULUS * 100)}%. Baca lagi kartunya, lalu coba ulangi.`;
    perbarui((p) => catatKuis(p, topik, benar, total, new Date().toISOString()));
    hasil.querySelector('[data-simpan-info]')!.textContent = tersedia()
      ? 'Skor terbaikmu tersimpan di perangkat ini.'
      : 'Penyimpanan perangkat tidak tersedia, jadi skor hanya bertahan selama halaman ini terbuka.';
    hasil.hidden = false;
    hasil.focus();
  };

  for (const s of soal) {
    const kunci = Number(s.dataset.benar);
    const tombol = [...s.querySelectorAll<HTMLButtonElement>('[data-pilihan]')];
    const umpan = s.querySelector<HTMLElement>('[data-umpan]')!;
    for (const b of tombol) {
      b.addEventListener('click', () => {
        if (b.getAttribute('aria-disabled') === 'true') return;
        const pilih = Number(b.dataset.pilihan);
        const tepat = pilih === kunci;
        if (tepat) benar++;
        tombol.forEach((x) => x.setAttribute('aria-disabled', 'true'));
        const tombolBenar = tombol[kunci]!;
        tombolBenar.classList.add('benar');
        tombolBenar.querySelector('[data-tanda]')!.textContent = '✓ Jawaban benar';
        if (!tepat) {
          b.classList.add('salah');
          b.querySelector('[data-tanda]')!.textContent = '✗ Pilihanmu';
        }
        const teksBenar = tombolBenar.querySelector('.pilihan__teks')!.textContent;
        umpan.querySelector('[data-hasil]')!.textContent = tepat
          ? '✓ Benar!'
          : `✗ Belum tepat. Jawaban yang benar: ${teksBenar}`;
        umpan.hidden = false;
        umpan.focus();
      });
    }
    s.querySelector('[data-lanjut]')!.addEventListener('click', () => {
      if (indeks + 1 < soal.length) {
        tampilkan(indeks + 1);
        soal[indeks]!.querySelector<HTMLElement>('.soal__tanya')!.focus();
      } else selesai();
    });
  }

  hasil.querySelector('[data-ulangi]')!.addEventListener('click', () => {
    benar = 0;
    soal.forEach(setel);
    tampilkan(0);
    soal[0]!.querySelector<HTMLElement>('.soal__tanya')!.focus();
  });

  tampilkan(0);
}
