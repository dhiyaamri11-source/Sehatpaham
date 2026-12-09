import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Memastikan pasangan warna teks/latar di tokens.css memenuhi WCAG AA (≥ 4.5:1).
const css = readFileSync(new URL('../../src/styles/tokens.css', import.meta.url), 'utf8');
const token = (n: string) => {
  const m = css.match(new RegExp(`--${n}:\\s*(#[0-9a-f]{6})`, 'i'));
  if (!m) throw new Error(`token --${n} tidak ditemukan`);
  return m[1]!;
};
const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
};
const rasio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
};

const pasangan: [string, string][] = [
  ['warna-teks', 'warna-latar'],
  ['warna-teks-lemah', 'warna-latar'],
  ['warna-teks-lemah', 'warna-permukaan'],
  ['warna-utama', 'warna-permukaan'],
  ['warna-utama', 'warna-latar'],
  ['warna-utama-gelap', 'warna-utama-lembut'],
  ['warna-aksen', 'warna-aksen-lembut'],
  ['warna-mitos', 'warna-mitos-lembut'],
  ['warna-fakta', 'warna-fakta-lembut'],
  ['warna-sebagian', 'warna-sebagian-lembut'],
  ['warna-bahaya', 'warna-bahaya-lembut'],
  ['warna-teks', 'warna-info-lembut'],
];

describe('kontras warna (WCAG AA)', () => {
  for (const [teks, latar] of pasangan) {
    it(`${teks} di atas ${latar}`, () => {
      expect(rasio(token(teks), token(latar))).toBeGreaterThanOrEqual(4.5);
    });
  }
  it('teks putih di atas tombol utama', () => {
    expect(rasio('#ffffff', token('warna-utama'))).toBeGreaterThanOrEqual(4.5);
  });
});
