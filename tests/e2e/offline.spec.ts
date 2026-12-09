import { test, expect, type Page } from '@playwright/test';

async function tungguSiapOffline(page: Page) {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-siap-offline', '1', { timeout: 15000 });
  // Pastikan halaman ini sudah dikendalikan service worker.
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
}

test.describe('PWA offline', () => {
  test('pemasangan pertama: semua berkas disimpan, halaman tidak dimuat ulang tiba-tiba', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => ((window as unknown as { __penanda: number }).__penanda = 1));
    await expect(page.locator('html')).toHaveAttribute('data-siap-offline', '1', { timeout: 15000 });
    await expect(page.locator('[data-status-offline]')).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { __penanda?: number }).__penanda)).toBe(1);

    const daftar = await page.evaluate(async () => {
      const kunci = (await caches.keys()).filter((k) => k.startsWith('sehatpaham-'));
      const c = await caches.open(kunci[0]!);
      return { cache: kunci.length, url: (await c.keys()).map((r) => new URL(r.url).pathname) };
    });
    expect(daftar.cache).toBe(1);
    for (const u of ['/', '/topik/', '/topik/antibiotik/', '/topik/antibiotik/kuis/', '/progres/', '/cetak/semua/', '/guru/demam-anak/sd/', '/tanda-bahaya/', '/offline/', '/manifest.webmanifest']) {
      expect(daftar.url).toContain(u);
    }
    expect(daftar.url).not.toContain('/sw.js');
  });

  test('offline: halaman tersimpan tetap bisa dibuka dan dipakai', async ({ page, context }) => {
    await tungguSiapOffline(page);
    await context.setOffline(true);

    await page.goto('/topik/antibiotik/kuis/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Kuis: Antibiotik/);
    await expect(page.locator('#pita-offline')).toBeVisible();
    await page.locator('[data-soal="0"] [data-pilihan="0"]').click();
    await expect(page.locator('[data-soal="0"] [data-umpan]')).toBeVisible();

    // Parameter URL diabaikan saat mencari di cache.
    await page.goto('/topik/demam-anak/?lapisan=nakes');
    await expect(page.getByRole('tab', { name: /tenaga kesehatan/i })).toHaveAttribute('aria-selected', 'true');

    // Tanpa garis miring di akhir tetap ketemu.
    await page.goto('/topik');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page).toHaveTitle(/Topik/);

    await page.goto('/cetak/semua/');
    await expect(page.locator('[data-kartu-cetak]').first()).toBeVisible();
    await page.goto('/tanda-bahaya/');
    await expect(page.locator('h1')).toBeVisible();
  });

  test('offline: halaman yang tidak tersimpan → halaman offline', async ({ page, context }) => {
    await tungguSiapOffline(page);
    await context.setOffline(true);
    await page.goto('/belum-ada-halaman-ini/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kamu sedang offline');
    await page.getByRole('link', { name: 'Daftar topik' }).click();
    await expect(page).toHaveURL(/\/topik\/$/);
  });

  test('kembali online: pita offline hilang', async ({ page, context }) => {
    await tungguSiapOffline(page);
    await context.setOffline(true);
    await expect(page.locator('#pita-offline')).toBeVisible();
    await context.setOffline(false);
    await expect(page.locator('#pita-offline')).toBeHidden();
  });

  test('versi baru: pemberitahuan muncul, "Muat ulang" memakai versi baru', async ({ page, context, baseURL }) => {
    await tungguSiapOffline(page);
    const awal = await page.evaluate(async () => (await caches.keys()).join());
    // Server menyajikan sw.js berbeda untuk konteks ini saja.
    await context.addCookies([{ name: 'uji-sw', value: 'v2', url: baseURL! }]);
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())!.update());
    const kotak = page.locator('#pembaruan');
    await expect(kotak).toBeVisible({ timeout: 15000 });
    await expect(page.locator('#notifikasi-langsung')).toHaveText(/Versi baru tersedia/);
    await page.evaluate(() => ((window as unknown as { __penanda: number }).__penanda = 1));
    await Promise.all([page.waitForEvent('load'), kotak.getByRole('button', { name: 'Muat ulang' }).click()]);
    expect(await page.evaluate(() => (window as unknown as { __penanda?: number }).__penanda)).toBeUndefined();
    await expect(page.locator('#pembaruan')).toBeHidden();
    // Cache versi lama tetap satu (versi isi sama), service worker baru aktif.
    const reg = await page.evaluate(async () => {
      const r = (await navigator.serviceWorker.getRegistration())!;
      return { waiting: !!r.waiting, active: !!r.active };
    });
    expect(reg).toEqual({ waiting: false, active: true });
    expect(await page.evaluate(async () => (await caches.keys()).join())).toBe(awal);
  });

  test('versi baru: "Nanti" menutup pemberitahuan tanpa memuat ulang', async ({ page, context, baseURL }) => {
    await tungguSiapOffline(page);
    await context.addCookies([{ name: 'uji-sw', value: 'v3', url: baseURL! }]);
    await page.evaluate(() => ((window as unknown as { __penanda: number }).__penanda = 1));
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())!.update());
    await expect(page.locator('#pembaruan')).toBeVisible({ timeout: 15000 });
    await page.getByRole('button', { name: 'Nanti' }).click();
    await expect(page.locator('#pembaruan')).toBeHidden();
    expect(await page.evaluate(() => (window as unknown as { __penanda?: number }).__penanda)).toBe(1);
  });

  test('manifest & ikon valid', async ({ request }) => {
    const m = await (await request.get('/manifest.webmanifest')).json();
    expect(m).toMatchObject({ lang: 'id', display: 'standalone', start_url: '/', scope: '/' });
    for (const ikon of m.icons) {
      const r = await request.get(ikon.src);
      expect(r.ok()).toBe(true);
      const b = await r.body();
      expect(b.subarray(1, 4).toString()).toBe('PNG');
      const [w, h] = [b.readUInt32BE(16), b.readUInt32BE(20)];
      expect(`${w}x${h}`).toBe(ikon.sizes);
    }
    expect(m.icons.some((i: { purpose: string }) => i.purpose === 'maskable')).toBe(true);
  });
});
