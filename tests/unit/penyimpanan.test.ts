import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { _setUlang, baca, hapus, simpan, tersedia } from '../../src/scripts/penyimpanan';

class PenyimpananPalsu implements Storage {
  data = new Map<string, string>();
  constructor(private gagal: 'tidak' | 'tulis' | 'semua' = 'tidak') {}
  get length() { return this.data.size; }
  clear() { this.data.clear(); }
  key(i: number) { return [...this.data.keys()][i] ?? null; }
  getItem(k: string) { if (this.gagal === 'semua') throw new Error('SecurityError'); return this.data.get(k) ?? null; }
  setItem(k: string, v: string) { if (this.gagal !== 'tidak') throw new Error('QuotaExceededError'); this.data.set(k, v); }
  removeItem(k: string) { this.data.delete(k); }
}

const pasang = (s: unknown) => Object.defineProperty(globalThis, 'localStorage', { value: s, configurable: true, writable: true });

beforeEach(() => _setUlang());
afterEach(() => { pasang(undefined); _setUlang(); });

describe('penyimpanan', () => {
  it('menyimpan & membaca JSON dengan awalan', () => {
    const s = new PenyimpananPalsu();
    pasang(s);
    expect(simpan('lapisan', 'nakes')).toBe(true);
    expect(baca('lapisan', 'masyarakat')).toBe('nakes');
    expect(s.data.has('sehatpaham:lapisan')).toBe(true);
  });

  it('memakai nilai bawaan bila kosong atau rusak', () => {
    const s = new PenyimpananPalsu();
    pasang(s);
    expect(baca('x', 42)).toBe(42);
    s.data.set('sehatpaham:x', '{rusak');
    expect(baca('x', 42)).toBe(42);
  });

  it('kuota penuh/diblokir: tidak melempar galat, jatuh ke memori', () => {
    pasang(new PenyimpananPalsu('tulis'));
    expect(tersedia()).toBe(false);
    expect(simpan('lapisan', 'nakes')).toBe(false);
    expect(baca('lapisan', 'masyarakat')).toBe('nakes'); // dari memori
  });

  it('akses localStorage melempar SecurityError: tetap aman', () => {
    pasang(new PenyimpananPalsu('semua'));
    expect(() => simpan('a', 1)).not.toThrow();
    expect(baca('a', 0)).toBe(1);
  });

  it('tanpa localStorage sama sekali (mis. SSR)', () => {
    pasang(undefined);
    expect(tersedia()).toBe(false);
    simpan('a', [1, 2]);
    expect(baca('a', [])).toEqual([1, 2]);
    hapus('a');
    expect(baca('a', [])).toEqual([]);
  });
});

import { lapisanAwal } from '../../src/scripts/lapisan';
describe('lapisanAwal', () => {
  it('URL menang atas pilihan tersimpan', () => expect(lapisanAwal('?lapisan=nakes', 'masyarakat')).toBe('nakes'));
  it('pilihan tersimpan dipakai bila URL kosong', () => expect(lapisanAwal('', 'nakes')).toBe('nakes'));
  it('nilai aneh diabaikan → masyarakat', () => {
    expect(lapisanAwal('?lapisan=admin', 'x')).toBe('masyarakat');
    expect(lapisanAwal('', null)).toBe('masyarakat');
  });
});
