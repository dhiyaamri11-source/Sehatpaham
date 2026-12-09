/**
 * Menggabungkan base path situs (mis. "/sehatpaham/" di GitHub Pages) dengan path internal.
 * Selalu menghasilkan path diawali "/" dan diakhiri "/" untuk halaman (trailingSlash: 'always'),
 * kecuali path yang jelas merupakan berkas (memiliki ekstensi) atau berisi query/hash.
 */
export function gabungBase(base: string, path: string): string {
  const b = '/' + base.replace(/^\/+|\/+$/g, '');
  const bersih = path.replace(/^\/+/, '');
  let hasil = (b === '/' ? '' : b) + '/' + bersih;
  const [jalur, ekor = ''] = splitEkor(hasil);
  hasil = jalur;
  const berkas = /\.[a-z0-9]+$/i.test(jalur);
  if (!berkas && !hasil.endsWith('/')) hasil += '/';
  return hasil + ekor;
}

function splitEkor(s: string): [string, string] {
  const i = s.search(/[?#]/);
  return i === -1 ? [s, ''] : [s.slice(0, i), s.slice(i)];
}

/** Versi praktis yang memakai BASE_URL dari Astro. */
export function tautan(path: string): string {
  return gabungBase(import.meta.env.BASE_URL, path);
}
