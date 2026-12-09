import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { skemaSumber, skemaTopik, skemaUmum, type Sumber, type Topik } from '../../src/lib/skema';
import { bolehTampil, perluTinjauUlang, validasiTopik, validasiUmum } from '../../src/lib/validasi';

const baca = (rel: string) => parse(readFileSync(new URL(`../../${rel}`, import.meta.url), 'utf8'));

const sumber = new Map<string, Sumber>(
  (baca('src/content/sumber.yaml') as unknown[]).map((s) => {
    const d = skemaSumber.parse(s);
    return [d.id, d];
  }),
);

const topikNyata = readdirSync(new URL('../../src/content/topik/', import.meta.url)).filter((f) => f.endsWith('.yaml'));
const muat = (f: string): Topik => skemaTopik.parse(baca(`src/content/topik/${f}`));
const salin = <T>(x: T): T => structuredClone(x);
const dasar = () => muat('demam-anak.yaml');

describe('konten nyata', () => {
  it('ada tiga topik contoh', () => expect(topikNyata).toHaveLength(3));
  for (const f of topikNyata) {
    it(`${f} lolos skema & validasi silang`, () => {
      expect(validasiTopik(f, muat(f), sumber)).toEqual([]);
    });
    it(`${f} berstatus draf-AI`, () => expect(muat(f).status).toBe('draf-AI'));
  }
  it('umum/tanda-bahaya.yaml lolos', () => {
    const u = skemaUmum.parse(baca('src/content/umum/tanda-bahaya.yaml'));
    expect(validasiUmum('tanda-bahaya', u, sumber)).toEqual([]);
  });
});

describe('skema menolak konten yang tidak lengkap', () => {
  const mentah = () => baca('src/content/topik/demam-anak.yaml');

  it('topik tanpa kutipan', () => {
    const t = mentah();
    t.kutipan = [];
    expect(skemaTopik.safeParse(t).success).toBe(false);
  });
  it('pernyataan tanpa dasar kutipan', () => {
    const t = mentah();
    t.klaim[0].masyarakat.penjelasan[0].dasar = [];
    expect(skemaTopik.safeParse(t).success).toBe(false);
  });
  it('tanpa tanda bahaya', () => {
    const t = mentah();
    t.tandaBahaya = [];
    expect(skemaTopik.safeParse(t).success).toBe(false);
  });
  it('ringkasKartu terlalu panjang untuk kartu cetak', () => {
    const t = mentah();
    t.klaim[0].ringkasKartu = 'x'.repeat(221);
    expect(skemaTopik.safeParse(t).success).toBe(false);
  });
  it('status di luar alur kerja', () => {
    const t = mentah();
    t.status = 'final';
    expect(skemaTopik.safeParse(t).success).toBe(false);
  });
  it('kuis kurang dari 3 soal', () => {
    const t = mentah();
    t.kuis = t.kuis.slice(0, 2);
    expect(skemaTopik.safeParse(t).success).toBe(false);
  });
  it('lapisan nakes tanpa poin untuk pasien', () => {
    const t = mentah();
    t.klaim[0].nakes.poinUntukPasien = [];
    expect(skemaTopik.safeParse(t).success).toBe(false);
  });
});

describe('validasi silang menolak', () => {
  it('dasar yang menunjuk kutipan tidak ada', () => {
    const t = salin(dasar());
    t.klaim[0]!.masyarakat.penjelasan[0]!.dasar = ['kutipan-hantu'];
    expect(validasiTopik('x', t, sumber).join()).toMatch(/kutipan-hantu/);
  });
  it('kutipan dari dokumen yang tidak terdaftar', () => {
    const t = salin(dasar());
    t.kutipan[0]!.dokumen = 'blog-acak';
    expect(validasiTopik('x', t, sumber).join()).toMatch(/blog-acak/);
  });
  it('kutipan lebih dari dua kalimat', () => {
    const t = salin(dasar());
    t.kutipan[0]!.kutipan = 'Satu. Dua. Tiga.';
    expect(validasiTopik('x', t, sumber).join()).toMatch(/lebih dari 2 kalimat/);
  });
  it('soal menunjuk klaim yang tidak ada & jawaban di luar pilihan', () => {
    const t = salin(dasar());
    t.kuis[0]!.klaimTerkait = 'tidak-ada';
    t.kuis[1]!.jawabanBenar = 9;
    const g = validasiTopik('x', t, sumber).join('\n');
    expect(g).toMatch(/tidak-ada/);
    expect(g).toMatch(/jawabanBenar/);
  });
  it('jumlah menit aktivitas modul guru tidak sama dengan durasi', () => {
    const t = salin(dasar());
    t.modulGuru.sd!.durasiMenit = 30;
    expect(validasiTopik('x', t, sumber).join()).toMatch(/modul sd/);
  });
});

describe('aturan status', () => {
  const peninjauan = { ditinjauOleh: [{ nama: 'dr. Contoh', kredensial: 'Dokter' }], tanggalTinjau: new Date('2026-12-10'), tinjauUlangBulan: 12 };

  it('draf-AI boleh memuat penanda TIDAK DITEMUKAN', () => {
    expect(validasiTopik('antibiotik', muat('antibiotik.yaml'), sumber)).toEqual([]);
  });
  it('diverifikasi DITOLAK bila masih ada penanda TIDAK DITEMUKAN di entri', () => {
    const t = { ...salin(muat('antibiotik.yaml')), status: 'diverifikasi' as const, peninjauan };
    expect(validasiTopik('antibiotik', t, sumber).join()).toMatch(/TIDAK DITEMUKAN/);
  });
  it('diverifikasi DITOLAK bila metadata dokumen sumbernya masih bertanda TIDAK DITEMUKAN', () => {
    // demam-anak tidak punya penanda di entrinya, tetapi metadata idai-demam-anak-2014 & buku-kia-2024 masih punya.
    const t = { ...salin(dasar()), status: 'diverifikasi' as const, peninjauan };
    expect(validasiTopik('demam-anak', t, sumber).join()).toMatch(/metadata dokumen sumber/);
  });
  it('diverifikasi tanpa data peninjauan ditolak', () => {
    const t = { ...salin(dasar()), status: 'diverifikasi' as const };
    expect(validasiTopik('x', t, sumber).join()).toMatch(/peninjauan/);
  });
  it('terbit ditolak bila konflik sumber belum diputuskan peninjau', () => {
    const t = {
      ...salin(dasar()),
      status: 'terbit' as const,
      peninjauan,
      konflik: [{ uraian: '[KONFLIK SUMBER] contoh', dokumen: ['buku-kia-2024', 'idai-demam-anak-2014'], diutamakan: 'buku-kia-2024', alasan: 'lebih baru' }],
    };
    expect(validasiTopik('x', t, sumber).join()).toMatch(/keputusanPeninjau/);
  });
  it('mode publik hanya menampilkan "terbit"; pratinjau menampilkan semua', () => {
    expect(bolehTampil('draf-AI', false)).toBe(false);
    expect(bolehTampil('diverifikasi', false)).toBe(false);
    expect(bolehTampil('terbit', false)).toBe(true);
    expect(bolehTampil('draf-AI', true)).toBe(true);
  });
  it('perlu tinjau ulang setelah melewati batas bulan', () => {
    expect(perluTinjauUlang(new Date('2025-01-01'), 12, new Date('2026-12-09'))).toBe(true);
    expect(perluTinjauUlang(new Date('2026-06-01'), 12, new Date('2026-12-09'))).toBe(false);
  });
});

describe('templat topik baru', () => {
  it('lolos skema (supaya bisa langsung disalin)', () => {
    const r = skemaTopik.safeParse(baca('src/templat/topik-baru.yaml'));
    expect(r.success).toBe(true);
  });
});
