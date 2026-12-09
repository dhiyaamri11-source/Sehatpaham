import { describe, expect, it } from 'vitest';
import { gabungBase } from '../../src/lib/tautan';

describe('gabungBase', () => {
  it('base root', () => {
    expect(gabungBase('/', '/')).toBe('/');
    expect(gabungBase('/', 'topik')).toBe('/topik/');
    expect(gabungBase('/', '/topik/demam/')).toBe('/topik/demam/');
  });
  it('base subfolder GitHub Pages', () => {
    expect(gabungBase('/sehatpaham', '/')).toBe('/sehatpaham/');
    expect(gabungBase('/sehatpaham/', 'topik')).toBe('/sehatpaham/topik/');
  });
  it('berkas tidak diberi garis miring akhir', () => {
    expect(gabungBase('/sehatpaham/', 'favicon.svg')).toBe('/sehatpaham/favicon.svg');
  });
  it('query & hash dipertahankan', () => {
    expect(gabungBase('/', 'topik?kategori=anak')).toBe('/topik/?kategori=anak');
    expect(gabungBase('/x/', 'tentang#metode')).toBe('/x/tentang/#metode');
  });
});
