import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

/** Kunci jawaban dibaca dari berkas konten, bukan ditulis ulang di tes. */
const kuis = (id: string) =>
  (parse(readFileSync(`src/content/topik/${id}.yaml`, 'utf8')) as { kuis: { jawabanBenar: number; pilihan: string[] }[]; klaim: { id: string }[] });

const AXE = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function kerjakan(page: Page, id: string, semuaBenar: boolean) {
  const { kuis: soal } = kuis(id);
  await page.goto(`/topik/${id}/kuis/`);
  for (const [i, s] of soal.entries()) {
    const aktif = page.locator('[data-soal]:visible');
    await expect(aktif).toHaveCount(1);
    await expect(page.locator('[data-posisi]')).toHaveText(`Soal ${i + 1} dari ${soal.length}`);
    const pilih = semuaBenar ? s.jawabanBenar : (s.jawabanBenar + 1) % s.pilihan.length;
    await aktif.locator(`[data-pilihan="${pilih}"]`).click();
    await expect(aktif.locator('[data-umpan]')).toBeFocused();
    await aktif.locator('[data-lanjut]').click();
  }
}

async function balikSemua(page: Page, id: string) {
  await page.goto(`/topik/${id}/?lapisan=masyarakat`);
  for (const k of kuis(id).klaim) {
    await page.locator(`[data-kartu="${k.id}"] .kartu__depan [data-balik]`).click();
    await expect(page.locator(`[data-kartu="${k.id}"]`)).toHaveClass(/kartu--terbalik/);
  }
}

test.describe('kuis', () => {
  test('satu soal per layar, umpan balik dengan teks, skor & simpan', async ({ page }) => {
    const { kuis: soal } = kuis('antibiotik');
    await page.goto('/topik/antibiotik/kuis/');
    const s1 = page.locator('[data-soal="0"]');
    const salah = (soal[0]!.jawabanBenar + 1) % soal[0]!.pilihan.length;
    await s1.locator(`[data-pilihan="${salah}"]`).click();
    await expect(s1.locator('[data-hasil]')).toContainText('Belum tepat. Jawaban yang benar: ' + soal[0]!.pilihan[soal[0]!.jawabanBenar]);
    await expect(s1.locator(`[data-pilihan="${salah}"]`)).toContainText('Pilihanmu');
    // Pilihan dikunci setelah menjawab.
    await expect(s1.locator('[data-pilihan]').first()).toHaveAttribute('aria-disabled', 'true');
    await s1.locator(`[data-pilihan="${soal[0]!.jawabanBenar}"]`).click({ force: true });
    await expect(s1.locator('[data-hasil]')).toContainText('Belum tepat');
    // Tautan ke kartu terkait memaksa lapisan masyarakat.
    await expect(s1.getByRole('link', { name: /kartu terkait/ })).toHaveAttribute('href', /\?lapisan=masyarakat#kartu-/);
    await s1.locator('[data-lanjut]').click();
    await expect(page.locator('[data-soal="1"] .soal__tanya')).toBeFocused();
    for (const [i, s] of soal.entries()) {
      if (i === 0) continue;
      await page.locator(`[data-soal="${i}"] [data-pilihan="${s.jawabanBenar}"]`).click();
      await page.locator(`[data-soal="${i}"] [data-lanjut]`).click();
    }
    const hasil = page.locator('[data-hasil-akhir]');
    await expect(hasil).toBeFocused();
    await expect(hasil.locator('[data-skor]')).toHaveText(`${soal.length - 1} dari ${soal.length} benar (${Math.round(((soal.length - 1) / soal.length) * 100)}%)`);
    const tersimpan = await page.evaluate(() => JSON.parse(localStorage.getItem('sehatpaham:progres')!));
    expect(tersimpan.topik.antibiotik.kuis).toMatchObject({ skorTerbaik: soal.length - 1, total: soal.length, percobaan: 1 });
  });

  test('ulangi kuis mengatur ulang pilihan & tetap menyimpan skor terbaik', async ({ page }) => {
    await kerjakan(page, 'demam-anak', true);
    await page.locator('[data-ulangi]').click();
    await expect(page.locator('[data-soal="0"] .soal__tanya')).toBeFocused();
    await expect(page.locator('[data-soal="0"] [data-pilihan]').first()).not.toHaveAttribute('aria-disabled', 'true');
    await expect(page.locator('[data-soal="0"] [data-umpan]')).toBeHidden();
    await kerjakan(page, 'demam-anak', false);
    const p = await page.evaluate(() => JSON.parse(localStorage.getItem('sehatpaham:progres')!));
    expect(p.topik['demam-anak'].kuis.skorTerbaik).toBe(kuis('demam-anak').kuis.length);
    expect(p.topik['demam-anak'].kuis.percobaan).toBe(2);
  });

  test('hasil kuis lolos axe', async ({ page }) => {
    await kerjakan(page, 'imunisasi', true);
    await expect(page.locator('[data-hasil-akhir]')).toBeVisible();
    const r = await new AxeBuilder({ page }).withTags(AXE).analyze();
    expect(r.violations.map((v) => v.id)).toEqual([]);
  });

  test('tanpa JavaScript: semua soal tampil dengan kunci jawaban', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto('/topik/antibiotik/kuis/');
    const n = kuis('antibiotik').kuis.length;
    await expect(page.locator('[data-soal]:visible')).toHaveCount(n);
    await expect(page.locator('details.kunci')).toHaveCount(n);
    await expect(page.locator('[data-pilihan]:visible')).toHaveCount(0);
    await ctx.close();
  });
});

test.describe('progres & lencana', () => {
  test('balik kartu tercatat, lencana Pembaca Teliti diumumkan', async ({ page }) => {
    const n = kuis('antibiotik').klaim.length;
    await balikSemua(page, 'antibiotik');
    await expect(page.locator('[data-jumlah-kartu]')).toHaveText(String(n));
    await expect(page.locator('#notifikasi')).toBeVisible();
    await expect(page.locator('#notifikasi-langsung')).toHaveText(/Lencana baru: .*Pembaca Teliti/);
    await page.getByRole('button', { name: 'Tutup pemberitahuan' }).click();
    await expect(page.locator('#notifikasi')).toBeHidden();
    // Membalik kembali tidak menggandakan hitungan; muat ulang tetap tersimpan.
    await page.reload();
    await expect(page.locator('[data-jumlah-kartu]')).toHaveText(String(n));
  });

  test('menyelesaikan topik → status Selesai & lencana di halaman progres', async ({ page }) => {
    await balikSemua(page, 'antibiotik');
    await kerjakan(page, 'antibiotik', true);
    await page.goto('/progres/');
    const baris = page.locator('[data-baris-topik="antibiotik"]');
    await expect(baris.locator('[data-status-topik]')).toHaveText('✓ Selesai');
    await expect(page.locator('[data-lencana="pembaca-teliti"]')).toHaveClass(/diperoleh/);
    await expect(page.locator('[data-lencana="lulus-kuis"] [data-status-lencana]')).toContainText('Diperoleh');
    await expect(page.locator('[data-lencana="tuntas"]')).not.toHaveClass(/diperoleh/);
    const r = await new AxeBuilder({ page }).withTags(AXE).analyze();
    expect(r.violations.map((v) => v.id)).toEqual([]);
  });

  test('semua topik selesai → Penjelajah & Tuntas', async ({ page }) => {
    for (const id of ['demam-anak', 'imunisasi', 'antibiotik']) {
      await balikSemua(page, id);
      await kerjakan(page, id, true);
    }
    await page.goto('/progres/');
    for (const l of ['pembaca-teliti', 'lulus-kuis', 'penjelajah', 'tuntas']) {
      await expect(page.locator(`[data-lencana="${l}"]`)).toHaveClass(/diperoleh/);
    }
  });

  test('hapus progres butuh konfirmasi dua langkah', async ({ page }) => {
    await kerjakan(page, 'antibiotik', true);
    await page.goto('/progres/');
    await expect(page.locator('[data-lencana="lulus-kuis"]')).toHaveClass(/diperoleh/);
    await page.getByRole('button', { name: 'Hapus progres' }).click();
    await page.getByRole('button', { name: 'Batal' }).click();
    await expect(page.getByRole('button', { name: 'Hapus progres' })).toBeFocused();
    await expect(page.locator('[data-lencana="lulus-kuis"]')).toHaveClass(/diperoleh/);
    await page.getByRole('button', { name: 'Hapus progres' }).click();
    await page.getByRole('button', { name: 'Ya, hapus' }).click();
    await expect(page.locator('[data-info-hapus]')).toHaveText('Progres dan lencana sudah dihapus.');
    await expect(page.locator('[data-lencana="lulus-kuis"]')).not.toHaveClass(/diperoleh/);
    await expect(page.locator('[data-baris-topik="antibiotik"] [data-skor-kuis]')).toHaveText('Belum dikerjakan');
    expect(await page.evaluate(() => localStorage.getItem('sehatpaham:progres'))).toBeNull();
  });

  test('data progres rusak tidak membuat halaman error', async ({ page }) => {
    const galat: string[] = [];
    page.on('pageerror', (e) => galat.push(e.message));
    await page.goto('/progres/');
    await page.evaluate(() => localStorage.setItem('sehatpaham:progres', '{bukan json'));
    await page.reload();
    await expect(page.locator('[data-baris-topik="antibiotik"] [data-status-topik]')).toHaveText('Belum dimulai');
    await page.goto('/topik/antibiotik/');
    await page.locator('.kartu__depan [data-balik]').first().click();
    await expect(page.locator('[data-jumlah-kartu]')).toHaveText('1');
    expect(galat).toEqual([]);
  });

  test('localStorage diblokir: kuis tetap jalan dan ada pemberitahuan', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('diblokir', 'SecurityError'); } });
    });
    const galat: string[] = [];
    page.on('pageerror', (e) => galat.push(e.message));
    await kerjakan(page, 'antibiotik', true);
    await expect(page.locator('[data-simpan-info]')).toContainText('tidak tersedia');
    await page.goto('/progres/');
    await expect(page.locator('[data-tidak-tersimpan]')).toBeVisible();
    expect(galat).toEqual([]);
  });

  test('tanpa JavaScript: halaman progres memberi tahu perlunya JavaScript', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto('/progres/');
    await expect(page.getByText('Aktifkan JavaScript untuk melihat progres')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Hapus progres' })).toBeHidden();
    await ctx.close();
  });
});
