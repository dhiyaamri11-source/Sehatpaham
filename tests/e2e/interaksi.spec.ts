import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const URL_TOPIK = '/topik/demam-anak/';
const kartu = (page: Page, i = 0) => page.locator('[data-kartu]').nth(i);

test.describe('kartu mitos/fakta', () => {
  test('awal: hanya sisi depan; tombol membalik & memindahkan fokus ke jawaban', async ({ page }) => {
    await page.goto(URL_TOPIK);
    const k = kartu(page);
    await expect(k.locator('[data-sisi="belakang"]')).toBeHidden();
    const tombol = k.getByRole('button', { name: /Balik kartu/ });
    await expect(tombol).toHaveAttribute('aria-expanded', 'false');

    await tombol.click();
    await expect(k.locator('[data-sisi="belakang"]')).toBeVisible();
    await expect(k.locator('[data-sisi="depan"]')).toBeHidden();
    await expect(k.locator('[data-sisi="belakang"]')).toBeFocused();
    await expect(k.locator('.label-status')).toHaveText(/Mitos|Fakta|Sebagian benar/);

    await k.getByRole('button', { name: 'Kembali ke klaim' }).click();
    await expect(k.locator('[data-sisi="depan"]')).toBeVisible();
    await expect(k.getByRole('button', { name: /Balik kartu/ })).toBeFocused();
  });

  test('keyboard: Enter dan Spasi membalik kartu', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium');
    await page.goto(URL_TOPIK);
    const k = kartu(page);
    await k.getByRole('button', { name: /Balik kartu/ }).focus();
    await page.keyboard.press('Enter');
    await expect(k.locator('[data-sisi="belakang"]')).toBeVisible();
    await page.keyboard.press('Tab'); // ke tautan/tombol berikutnya di sisi belakang
    await k.getByRole('button', { name: 'Kembali ke klaim' }).focus();
    await page.keyboard.press('Space');
    await expect(k.locator('[data-sisi="depan"]')).toBeVisible();
  });

  test('ketuk di mana saja pada sisi depan membalik kartu', async ({ page }) => {
    await page.goto(URL_TOPIK);
    const k = kartu(page, 1);
    await k.locator('.kartu__klaim').click();
    await expect(k.locator('[data-sisi="belakang"]')).toBeVisible();
  });

  test('geser horizontal membalik kartu (sekali saja)', async ({ page }) => {
    await page.goto(URL_TOPIK);
    const k = kartu(page, 2);
    await k.scrollIntoViewIfNeeded();
    const box = (await k.locator('.kartu__nomor').boundingBox())!;
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width - 10, y);
    await page.mouse.down();
    await page.mouse.move(box.x + 20, y, { steps: 6 });
    await page.mouse.up();
    await expect(k.locator('[data-sisi="belakang"]')).toBeVisible();
    await page.waitForTimeout(400);
    await expect(k.locator('[data-sisi="belakang"]')).toBeVisible(); // tidak terbalik dua kali
  });

  test('mengirim event kartu:dibalik untuk pencatatan progres', async ({ page }) => {
    await page.goto(URL_TOPIK);
    await page.evaluate(() => {
      (window as unknown as { ev: unknown[] }).ev = [];
      document.addEventListener('kartu:dibalik', (e) => (window as unknown as { ev: unknown[] }).ev.push((e as CustomEvent).detail));
    });
    await kartu(page).getByRole('button', { name: /Balik kartu/ }).click();
    await expect.poll(() => page.evaluate(() => (window as unknown as { ev: unknown[] }).ev)).toEqual([
      { topik: 'demam-anak', klaim: 'selimut-tebal', terbalik: true },
    ]);
  });

  test('prefers-reduced-motion: dibalik langsung tanpa animasi putar', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(URL_TOPIK);
    const k = kartu(page);
    await k.getByRole('button', { name: /Balik kartu/ }).click();
    await expect(k).not.toHaveClass(/kartu--berputar/);
    await expect(k.locator('[data-sisi="belakang"]')).toBeVisible();
  });

  test('aksesibilitas saat kartu terbalik (axe)', async ({ page }) => {
    await page.goto(URL_TOPIK);
    for (const b of await page.getByRole('button', { name: /Balik kartu/ }).all()) await b.click();
    const hasil = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(hasil.violations.map((v) => v.id)).toEqual([]);
  });
});

test.describe('lapisan Masyarakat / Tenaga Kesehatan', () => {
  test('bawaan masyarakat; pilih nakes; pilihan diingat setelah dimuat ulang', async ({ page }) => {
    await page.goto(URL_TOPIK);
    const tabNakes = page.getByRole('tab', { name: 'Tenaga Kesehatan' });
    await expect(page.getByRole('tab', { name: 'Masyarakat' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#panel-nakes')).toBeHidden();

    await tabNakes.click();
    await expect(tabNakes).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#panel-nakes')).toBeVisible();
    await expect(page.locator('#panel-masyarakat')).toBeHidden();
    await expect(page.locator('#panel-nakes')).toContainText('Poin yang perlu disampaikan ke pasien');

    await page.reload();
    await expect(page.locator('#panel-nakes')).toBeVisible();
  });

  test('?lapisan=masyarakat menang atas pilihan tersimpan', async ({ page }) => {
    await page.goto(URL_TOPIK);
    await page.getByRole('tab', { name: 'Tenaga Kesehatan' }).click();
    await page.goto(`${URL_TOPIK}?lapisan=masyarakat`);
    await expect(page.locator('#panel-masyarakat')).toBeVisible();
    await expect(page.locator('#panel-nakes')).toBeHidden();
  });

  test('keyboard: panah kanan/kiri berpindah tab', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium');
    await page.goto(URL_TOPIK);
    await page.getByRole('tab', { name: 'Masyarakat' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'Tenaga Kesehatan' })).toBeFocused();
    await expect(page.locator('#panel-nakes')).toBeVisible();
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('#panel-masyarakat')).toBeVisible();
  });

  test('satu sumber: setiap klaim muncul di kedua lapisan dengan status yang sama', async ({ page }) => {
    for (const url of ['/topik/demam-anak/', '/topik/imunisasi/', '/topik/antibiotik/']) {
      await page.goto(url);
      const statusMasyarakat = await page.locator('#panel-masyarakat .label-status').allTextContents();
      const statusNakes = await page.locator('#panel-nakes .label-status').allTextContents();
      expect(statusNakes.map((s) => s.trim())).toEqual(statusMasyarakat.map((s) => s.trim()));
    }
  });

  test('aksesibilitas tab nakes (axe)', async ({ page }) => {
    await page.goto(`${URL_TOPIK}?lapisan=nakes`);
    const hasil = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(hasil.violations.map((v) => v.id)).toEqual([]);
  });
});

test.describe('ketahanan', () => {
  test('localStorage diblokir: halaman tetap berfungsi tanpa galat', async ({ page }) => {
    const galat: string[] = [];
    page.on('pageerror', (e) => galat.push(e.message));
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('diblokir', 'SecurityError'); } });
    });
    await page.goto(URL_TOPIK);
    await page.getByRole('tab', { name: 'Tenaga Kesehatan' }).click();
    await expect(page.locator('#panel-nakes')).toBeVisible();
    await page.getByRole('tab', { name: 'Masyarakat' }).click();
    await kartu(page).getByRole('button', { name: /Balik kartu/ }).click();
    await expect(kartu(page).locator('[data-sisi="belakang"]')).toBeVisible();
    expect(galat).toEqual([]);
  });
});

test.describe('tanpa JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('kedua sisi kartu & kedua lapisan tetap terbaca', async ({ page }) => {
    await page.goto(URL_TOPIK);
    await expect(kartu(page).locator('[data-sisi="depan"]')).toBeVisible();
    await expect(kartu(page).locator('[data-sisi="belakang"]')).toBeVisible();
    await expect(page.getByRole('button', { name: /Balik kartu/ }).first()).toBeHidden();
    await expect(page.getByRole('tablist')).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Untuk tenaga kesehatan' })).toBeVisible();
    await expect(page.locator('#panel-nakes')).toContainText('Poin yang perlu disampaikan ke pasien');
  });
});
