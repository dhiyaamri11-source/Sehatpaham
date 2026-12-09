/* Service worker SehatPaham — dibuat otomatis saat build (integrasi/service-worker.mjs). Jangan diedit di dist/. */
const VERSI = '__VERSI__';
const BASE = '__BASE__';
const BERKAS = __BERKAS__;
const CACHE = 'sehatpaham-' + VERSI;
const HALAMAN_OFFLINE = BASE + 'offline/';

self.addEventListener('install', (e) => {
  // Ambil langsung dari jaringan (lewati cache HTTP) agar isi cache sesuai versi ini.
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BERKAS.map((u) => new Request(u, { cache: 'reload' })))));
  // Tidak memanggil skipWaiting di sini: versi baru menunggu persetujuan pengguna ("Muat ulang").
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (k.startsWith('sehatpaham-') && k !== CACHE) await caches.delete(k);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (e) => {
  if (e.data === 'LEWATI_TUNGGU') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return;
  e.respondWith(jawab(req, url));
});

async function jawab(req, url) {
  const cache = await caches.open(CACHE);
  let path = url.pathname;
  // /topik/x → /topik/x/ (situs memakai garis miring di akhir).
  if (req.mode === 'navigate' && !path.endsWith('/') && !/\.[a-z0-9]+$/i.test(path)) path += '/';
  // Cache dulu: hemat kuota & tetap jalan saat sinyal lemah. Isi diperbarui lewat versi service worker baru.
  const tersimpan = await cache.match(url.origin + path, { ignoreSearch: true });
  if (tersimpan) return tersimpan;
  try {
    return await fetch(req);
  } catch (err) {
    if (req.mode === 'navigate') {
      const offline = await cache.match(url.origin + HALAMAN_OFFLINE);
      if (offline) return offline;
    }
    throw err;
  }
}
