import { describe, expect, it } from 'vitest';
import { bagiLembar, BARIS, KARTU, KERTAS, KOLOM, posisi } from '../../src/lib/cetak';

describe('tata letak kartu cetak', () => {
  it('9 kartu remi muat di A4 potret', () => {
    expect(KARTU.lebarMm * KOLOM).toBeLessThanOrEqual(KERTAS.lebarMm - 10);
    expect(KARTU.tinggiMm * BARIS).toBeLessThanOrEqual(KERTAS.tinggiMm - 10);
  });
  it('membagi per 9 kartu', () => {
    expect(bagiLembar([...Array(10).keys()]).map((l) => l.length)).toEqual([9, 1]);
    expect(bagiLembar([])).toEqual([]);
  });
  it('sisi belakang dicerminkan per baris, baris tetap', () => {
    for (let i = 0; i < 9; i++) {
      const d = posisi(i, 'depan');
      const b = posisi(i, 'belakang');
      expect(b.baris).toBe(d.baris);
      expect(b.kolom).toBe(KOLOM + 1 - d.kolom);
    }
    expect(posisi(3, 'depan')).toEqual({ baris: 2, kolom: 1 });
    expect(posisi(3, 'belakang')).toEqual({ baris: 2, kolom: 3 });
  });
});

import { rujukanKlaim } from '../../src/lib/cetak';
describe('rujukanKlaim', () => {
  it('menggabung halaman per dokumen; halaman non-angka tanpa "hlm."', () => {
    const sumber = new Map([
      ['a', { singkatan: 'Dok A' }],
      ['b', { singkatan: 'Dok B' }],
    ]) as never;
    const kutipan = [
      { id: 'k1', dokumen: 'a', halaman: '3' },
      { id: 'k2', dokumen: 'a', halaman: '7' },
      { id: 'k3', dokumen: 'b', halaman: 'halaman web' },
      { id: 'k4', dokumen: 'a', halaman: '3' },
    ] as never;
    const klaim = { masyarakat: { penjelasan: [{ teks: 'x', dasar: ['k1', 'k3'] }, { teks: 'y', dasar: ['k2', 'k4'] }] } } as never;
    expect(rujukanKlaim(klaim, kutipan, sumber)).toBe('Dok A, hlm. 3, 7; Dok B, halaman web');
  });
});
