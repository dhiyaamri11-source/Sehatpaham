import { describe, expect, it } from 'vitest';
import { catatKartu, catatKuis, kosong, perbaruiLencana, rapikan, topikSelesai, type Katalog } from '../../src/scripts/progres';

const W = '2026-12-09T10:00:00.000Z';
const katalog: Katalog = {
  a: { judul: 'A', kartu: ['a1', 'a2'], soal: 4 },
  b: { judul: 'B', kartu: ['b1'], soal: 3 },
  c: { judul: 'C', kartu: ['c1'], soal: 3 },
};
const selesaikan = (p = kosong(), id: keyof typeof katalog) => {
  for (const k of katalog[id]!.kartu) p = catatKartu(p, id, k);
  return catatKuis(p, id, katalog[id]!.soal, katalog[id]!.soal, W);
};

describe('catatKartu', () => {
  it('tidak menggandakan kartu & tidak mengubah objek lama', () => {
    const p0 = kosong();
    const p1 = catatKartu(p0, 'a', 'a1');
    const p2 = catatKartu(p1, 'a', 'a1');
    expect(p2.topik.a!.kartuDibalik).toEqual(['a1']);
    expect(p0.topik).toEqual({});
    expect(p2).toBe(p1);
  });
});

describe('catatKuis', () => {
  it('menyimpan skor terbaik & menghitung percobaan', () => {
    let p = catatKuis(kosong(), 'a', 3, 4, W);
    p = catatKuis(p, 'a', 1, 4, W);
    expect(p.topik.a!.kuis).toMatchObject({ skorTerbaik: 3, total: 4, percobaan: 2 });
  });
});

describe('lencana', () => {
  it('pembaca teliti: semua kartu satu topik', () => {
    let p = catatKartu(kosong(), 'a', 'a1');
    expect(perbaruiLencana(p, katalog, W).baru).toEqual([]);
    p = catatKartu(p, 'a', 'a2');
    expect(perbaruiLencana(p, katalog, W).baru).toEqual(['pembaca-teliti']);
  });
  it('lulus kuis tepat di ambang 80%, tidak di bawahnya', () => {
    expect(perbaruiLencana(catatKuis(kosong(), 'a', 3, 4, W), katalog, W).baru).toEqual([]); // 75%
    expect(perbaruiLencana(catatKuis(kosong(), 'x', 4, 5, W), katalog, W).baru).toEqual([]); // topik di luar katalog
    expect(perbaruiLencana(catatKuis(kosong(), 'b', 3, 3, W), katalog, W).baru).toEqual(['lulus-kuis']);
    const k5: Katalog = { d: { judul: 'D', kartu: ['d1'], soal: 5 } };
    expect(perbaruiLencana(catatKuis(kosong(), 'd', 4, 5, W), k5, W).baru).toContain('lulus-kuis'); // 80%
  });
  it('penjelajah & tuntas setelah semua topik selesai; lencana tidak diberikan dua kali', () => {
    let p = selesaikan(kosong(), 'a');
    p = selesaikan(p, 'b');
    expect(topikSelesai(p, katalog, 'b')).toBe(true);
    let r = perbaruiLencana(p, katalog, W);
    expect(r.baru).toEqual(['pembaca-teliti', 'lulus-kuis']);
    p = selesaikan(r.progres, 'c');
    r = perbaruiLencana(p, katalog, W);
    expect(r.baru).toEqual(['penjelajah', 'tuntas']);
    expect(perbaruiLencana(r.progres, katalog, W).baru).toEqual([]);
  });
  it('katalog kosong tidak memberi lencana apa pun', () => {
    expect(perbaruiLencana(kosong(), {}, W).baru).toEqual([]);
  });
});

describe('rapikan (data dari penyimpanan)', () => {
  it('data rusak / versi lain → kosong', () => {
    expect(rapikan(null)).toEqual(kosong());
    expect(rapikan('teks')).toEqual(kosong());
    expect(rapikan({ versi: 99, topik: { a: { kartuDibalik: ['x'] } } })).toEqual(kosong());
  });
  it('membuang nilai tidak sah tetapi mempertahankan yang sah', () => {
    const r = rapikan({
      versi: 1,
      topik: { a: { kartuDibalik: ['a1', 'a1', 7], kuis: { skorTerbaik: 9, total: 4, percobaan: 1, terakhir: W } }, b: null },
      lencana: { 'lulus-kuis': W, palsu: W },
    });
    expect(r.topik.a).toEqual({ kartuDibalik: ['a1'] });
    expect(r.topik.b).toBeUndefined();
    expect(r.lencana).toEqual({ 'lulus-kuis': W });
  });
});
