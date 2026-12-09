import { describe, expect, it } from 'vitest';
import { nomoriRujukan } from '../../src/lib/rujukan';
import { tanggalIndonesia } from '../../src/lib/tanggal';
import type { Kutipan, Sumber } from '../../src/lib/skema';

const k = (id: string): Kutipan => ({ id, dokumen: 'd', halaman: '1', halamanPdf: 1, bagian: 'b', kutipan: 'x' });
const s = new Map<string, Sumber>([['d', { id: 'd' } as Sumber]]);

describe('nomoriRujukan', () => {
  it('menomori sesuai urutan kemunculan, tanpa ganda', () => {
    const { nomor } = nomoriRujukan(['c', 'a', 'c', 'b'], [k('a'), k('b'), k('c')], s);
    expect([nomor.get('c'), nomor.get('a'), nomor.get('b')]).toEqual([1, 2, 3]);
  });
  it('kutipan yang tidak dirujuk tetap masuk di akhir', () => {
    const { daftar } = nomoriRujukan(['b'], [k('a'), k('b')], s);
    expect(daftar.map((d) => d.kutipan.id)).toEqual(['b', 'a']);
  });
});

describe('tanggalIndonesia', () => {
  it('format Indonesia', () => expect(tanggalIndonesia(new Date('2026-12-09'))).toBe('9 Desember 2026'));
});
