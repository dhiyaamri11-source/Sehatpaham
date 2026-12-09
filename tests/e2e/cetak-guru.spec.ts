import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

const MM = 96 / 25.4; // px per mm (CSS)
const topik = (id: string) => parse(readFileSync(`src/content/topik/${id}.yaml`, 'utf8')) as { klaim: { id: string }[] };
const SEMUA = ['demam-anak', 'imunisasi', 'antibiotik'];
const jumlahSemua = SEMUA.reduce((n, id) => n + topik(id).klaim.length, 0);

/** Info halaman PDF tanpa pustaka tambahan: jumlah halaman & MediaBox (pt). */
function infoPdf(buf: Buffer) {
  const s = buf.toString('latin1');
  const halaman = (s.match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length;
  const kotak = [...s.matchAll(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/g)].map((m) => [Number(m[1]), Number(m[2])]);
  return { halaman, kotak };
}
const A4 = [595.28, 841.89];
const kiraA4 = ([w, h]: number[]) => Math.abs(w! - A4[0]!) < 2 && Math.abs(h! - A4[1]!) < 2;

async function cekKartuMuat(page: Page) {
  const luber = await page.locator('.kc').evaluateAll((el) =>
    el.filter((e) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1).map((e) => e.getAttribute('data-kartu-cetak') ?? e.getAttribute('data-kartu-cetak-belakang')),
  );
  expect(luber, 'teks kartu tidak boleh terpotong').toEqual([]);
}

test.describe('kartu cetak', () => {
  test('semua topik: jumlah kartu, depan & belakang berpasangan', async ({ page }) => {
    await page.goto('/cetak/semua/');
    await expect(page.locator('[data-kartu-cetak]')).toHaveCount(jumlahSemua);
    await expect(page.locator('[data-kartu-cetak-belakang]')).toHaveCount(jumlahSemua);
    await expect(page.locator('.lembar')).toHaveCount(Math.ceil(jumlahSemua / 9) * 2);
    await expect(page.locator('.kc__draf').first()).toBeVisible(); // pratinjau: draf diberi label
    await cekKartuMuat(page);
  });

  test('mode cetak: ukuran kartu remi 63×88 mm, belakang dicerminkan, teks tidak terpotong', async ({ page }) => {
    await page.goto('/cetak/semua/');
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.kepala')).toBeHidden();
    await expect(page.locator('.kaki')).toBeHidden();
    await expect(page.locator('.panduan')).toBeHidden();
    const ukuran = await page.locator('.kc').first().boundingBox();
    expect(Math.abs(ukuran!.width - 63 * MM)).toBeLessThan(1);
    expect(Math.abs(ukuran!.height - 88 * MM)).toBeLessThan(1);
    await cekKartuMuat(page);

    // Lembar pertama: kartu ke-1 (kolom kiri) → belakangnya di kolom kanan, baris sama.
    const lembar = page.locator('.lembar');
    const depan = lembar.nth(0).locator('[data-kartu-cetak]');
    const belakang = lembar.nth(1);
    const lebarLembar = (await lembar.nth(0).boundingBox())!;
    for (let i = 0; i < Math.min(9, jumlahSemua); i++) {
      const d = depan.nth(i);
      const kunci = await d.getAttribute('data-kartu-cetak');
      const kd = (await d.boundingBox())!;
      const kb = (await belakang.locator(`[data-kartu-cetak-belakang="${kunci}"]`).boundingBox())!;
      const pusat = lebarLembar.x + lebarLembar.width / 2;
      expect(Math.abs(kd.x + kd.width / 2 - pusat + (kb.x + kb.width / 2 - pusat))).toBeLessThan(1);
      expect(Math.abs(kd.y - lebarLembar.y - (kb.y - (await belakang.boundingBox())!.y))).toBeLessThan(1);
    }
  });

  test('PDF: A4, 2 halaman per 9 kartu', async ({ page }) => {
    await page.goto('/cetak/semua/');
    const { halaman, kotak } = infoPdf(await page.pdf({ preferCSSPageSize: true, printBackground: true }));
    expect(halaman).toBe(Math.ceil(jumlahSemua / 9) * 2);
    expect(kotak.length).toBeGreaterThan(0);
    expect(kotak.every(kiraA4)).toBe(true);

    await page.goto('/cetak/antibiotik/');
    expect(infoPdf(await page.pdf({ preferCSSPageSize: true })).halaman).toBe(2);
  });

  test('halaman topik menautkan versi kartu cetak', async ({ page }) => {
    await page.goto('/topik/imunisasi/');
    await page.getByRole('link', { name: 'Versi kartu cetak' }).click();
    await expect(page).toHaveURL(/\/cetak\/imunisasi\/$/);
    await expect(page.locator('[data-kartu-cetak]')).toHaveCount(topik('imunisasi').klaim.length);
  });
});

test.describe('modul guru', () => {
  test('daftar modul menautkan setiap jenjang', async ({ page }) => {
    await page.goto('/guru/');
    await expect(page.locator('a[href*="/guru/"][href$="/sd/"]')).toHaveCount(SEMUA.length);
    await page.getByRole('link', { name: /SMA\/SMK/ }).first().click();
    await expect(page.getByRole('heading', { level: 2, name: 'Tujuan pembelajaran' })).toBeVisible();
  });

  test('isi modul lengkap & siap cetak A4', async ({ page }) => {
    await page.goto('/guru/demam-anak/smp/');
    for (const h of ['Tujuan pembelajaran', /Langkah kegiatan/, 'Pertanyaan diskusi', /Bekal guru/, 'Catatan untuk guru']) {
      await expect(page.getByRole('heading', { level: 2, name: h })).toBeVisible();
    }
    await expect(page.locator('.tanda-bahaya')).toBeVisible();
    await expect(page.locator('.daftar-kunci li')).toHaveCount(topik('demam-anak').klaim.length);
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.kepala')).toBeHidden();
    await expect(page.locator('.aksi')).toBeHidden();
    await expect(page.locator('.tanda-bahaya')).toBeVisible();
    const { halaman, kotak } = infoPdf(await page.pdf({ preferCSSPageSize: true }));
    expect(halaman).toBeGreaterThan(0);
    expect(halaman).toBeLessThanOrEqual(6);
    expect(kotak.every(kiraA4)).toBe(true);
  });
});
