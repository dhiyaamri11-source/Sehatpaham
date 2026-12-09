import { describe, expect, it } from 'vitest';
import { keUrl, susunPrecache } from '../../integrasi/daftar-precache.mjs';

describe('daftar precache service worker', () => {
  it('memetakan index.html ke URL direktori, dengan base path', () => {
    expect(keUrl('index.html', '/')).toBe('/');
    expect(keUrl('topik/demam-anak/index.html', '/')).toBe('/topik/demam-anak/');
    expect(keUrl('_astro/a.css', '/repo')).toBe('/repo/_astro/a.css');
    expect(keUrl('topik/index.html', '/repo/')).toBe('/repo/topik/');
  });
  it('mengecualikan sw.js, 404, berkas tersembunyi; versi berubah bila isi berubah', () => {
    const berkas = [
      { path: 'index.html', isi: 'a' },
      { path: 'sw.js', isi: 'x' },
      { path: '404.html', isi: 'x' },
      { path: '.nojekyll', isi: '' },
      { path: 'offline/index.html', isi: 'o' },
    ];
    const r = susunPrecache(berkas, '/');
    expect(r.url).toEqual(['/', '/offline/']);
    expect(susunPrecache(berkas, '/').versi).toBe(r.versi);
    expect(susunPrecache([{ ...berkas[0]!, isi: 'b' }, ...berkas.slice(1)], '/').versi).not.toBe(r.versi);
    // sw.js tidak memengaruhi versi
    expect(susunPrecache([...berkas.slice(0, 1), { path: 'sw.js', isi: 'beda' }, ...berkas.slice(2)], '/').versi).toBe(r.versi);
  });
});
