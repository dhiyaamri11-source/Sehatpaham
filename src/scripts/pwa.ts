/**
 * Pendaftaran service worker + pemberitahuan versi baru + indikator offline.
 * Versi baru TIDAK langsung dipakai: pengguna memilih "Muat ulang" agar tidak ada halaman yang berganti tiba-tiba.
 */
function umumkan(pesan: string) {
  const el = document.getElementById('notifikasi-langsung');
  if (!el) return;
  el.textContent = '';
  setTimeout(() => (el.textContent = pesan), 50);
}

function pasangIndikatorOffline() {
  const pita = document.getElementById('pita-offline');
  if (!pita) return;
  const perbarui = () => {
    const offline = !navigator.onLine;
    if (pita.hidden === !offline) return;
    pita.hidden = !offline;
    if (offline) umumkan('Kamu sedang offline. Menampilkan halaman yang tersimpan.');
  };
  window.addEventListener('online', perbarui);
  window.addEventListener('offline', perbarui);
  perbarui();
}

function tawarkanPembaruan(pekerja: ServiceWorker) {
  const kotak = document.getElementById('pembaruan');
  if (!kotak || !kotak.hidden) return;
  kotak.hidden = false;
  umumkan('Versi baru tersedia. Pilih Muat ulang untuk memakainya.');
  kotak.querySelector('[data-muat-ulang]')?.addEventListener('click', () => {
    sessionStorage.setItem('sehatpaham:muat-ulang', '1');
    pekerja.postMessage('LEWATI_TUNGGU');
  });
  kotak.querySelector('[data-nanti]')?.addEventListener('click', () => (kotak.hidden = true));
}

export async function pasangPwa(base: string) {
  pasangIndikatorOffline();
  if (!('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker;

  sw.addEventListener('controllerchange', () => {
    // Muat ulang hanya bila pengguna yang memintanya (bukan saat pemasangan pertama).
    let diminta = false;
    try {
      diminta = sessionStorage.getItem('sehatpaham:muat-ulang') === '1';
      sessionStorage.removeItem('sehatpaham:muat-ulang');
    } catch {
      /* abaikan */
    }
    if (diminta) location.reload();
  });

  let reg: ServiceWorkerRegistration;
  try {
    reg = await sw.register(`${base}sw.js`, { scope: base });
  } catch {
    return; // mis. diblokir peramban: situs tetap jalan secara online
  }
  if (reg.waiting && sw.controller) tawarkanPembaruan(reg.waiting);
  reg.addEventListener('updatefound', () => {
    const baru = reg.installing;
    baru?.addEventListener('statechange', () => {
      if (baru.state === 'installed' && sw.controller) tawarkanPembaruan(baru);
    });
  });

  // Indikator "siap offline" di kaki halaman.
  await sw.ready;
  const status = document.querySelector<HTMLElement>('[data-status-offline]');
  if (status) status.hidden = false;
  document.documentElement.dataset.siapOffline = '1';
}
