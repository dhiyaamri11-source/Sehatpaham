import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const HALAMAN = ['/', '/topik/', '/topik/demam-anak/', '/topik/imunisasi/', '/topik/antibiotik/', '/topik/antibiotik/kuis/', '/progres/', '/cetak/', '/cetak/semua/', '/guru/', '/guru/demam-anak/smp/', '/tanda-bahaya/', '/tentang/', '/offline/'];

for (const url of HALAMAN) {
  test.describe(url, () => {
    test('tanpa pelanggaran aksesibilitas WCAG 2.x A/AA (axe)', async ({ page }) => {
      await page.goto(url);
      const hasil = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect(hasil.violations.map((v) => `${v.id}: ${v.nodes.length} elemen`)).toEqual([]);
    });

    test('menampilkan disclaimer & tautan tanda bahaya', async ({ page }) => {
      await page.goto(url);
      await expect(page.getByRole('complementary', { name: 'Pernyataan penting' }).first()).toContainText('Bukan alat diagnosis');
      await expect(page.getByRole('link', { name: /Tanda bahaya: kapan harus segera ke faskes/ })).toBeVisible();
    });

    test('tidak ada formulir/isian (bukan pemeriksa gejala)', async ({ page }) => {
      await page.goto(url);
      await expect(page.locator('form, input, select, textarea')).toHaveCount(0);
    });

    test('tidak ada geser horizontal', async ({ page }) => {
      await page.goto(url);
      const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      expect(sw).toBeLessThanOrEqual(cw);
    });
  });
}

test('Tab pertama ke "Lompat ke konten", lalu fokus pindah ke konten utama', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium');
  await page.goto('/topik/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Lompat ke konten' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#konten$/);
});

test('daftar topik → halaman topik', async ({ page }) => {
  await page.goto('/topik/');
  await expect(page.locator('[data-topik]')).toHaveCount(3);
  await page.getByRole('link', { name: 'Demam pada Anak' }).click();
  await expect(page).toHaveURL(/\/topik\/demam-anak\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Demam pada Anak');
});

test('halaman topik: banner draf, kartu, tanda bahaya, peninjau', async ({ page }) => {
  await page.goto('/topik/demam-anak/');
  await expect(page.locator('.banner-status')).toContainText('Draf AI — belum diverifikasi');
  await expect(page.locator('[data-kartu]')).toHaveCount(3);
  await expect(page.getByRole('heading', { name: /Tanda bahaya: segera ke fasilitas kesehatan/ })).toBeVisible();
  await expect(page.getByLabel('Penyusun dan peninjau')).toContainText('belum ditinjau tenaga kesehatan');
});

test('setiap penanda rujukan menaut ke kutipan yang ada di halaman', async ({ page }) => {
  for (const url of ['/topik/demam-anak/', '/topik/imunisasi/', '/topik/antibiotik/', '/tanda-bahaya/']) {
    await page.goto(url);
    const target = await page.locator('.sup-rujukan a').evaluateAll((as) => as.map((a) => a.getAttribute('href')!));
    expect(target.length).toBeGreaterThan(0);
    for (const h of new Set(target)) await expect(page.locator(h), `${url} ${h}`).toHaveCount(1);
  }
});

test('klik penanda rujukan membawa ke kutipannya', async ({ page }) => {
  await page.goto('/topik/antibiotik/');
  const penanda = page.locator('.tanda-bahaya .sup-rujukan a').first();
  const href = (await penanda.getAttribute('href'))!;
  await penanda.click();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
  await expect(page.locator(`${href} blockquote`)).toBeVisible();
});

test('status klaim tidak hanya disampaikan lewat warna (ada teks)', async ({ page }) => {
  await page.goto('/topik/antibiotik/');
  const label = page.locator('#panel-masyarakat .label-status');
  await expect(label).toHaveCount(3);
  for (const t of await label.allInnerTexts()) expect(t.trim()).toMatch(/^(Mitos|Fakta|Sebagian benar)$/);
});
