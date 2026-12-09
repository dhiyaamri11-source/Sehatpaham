import { defineConfig, devices } from '@playwright/test';

// Tes e2e berjalan terhadap build PRATINJAU (semua status tampil) yang disajikan `astro preview`.
// Jalankan: npm run test:e2e  (otomatis build:pratinjau lebih dulu)
const port = 4329;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'off',
    // Di lingkungan dengan Chromium terpasang di lokasi khusus, tunjuk lewat CHROMIUM_PATH.
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
  },
  projects: [
    { name: 'ponsel', use: { ...devices['Pixel 7'] } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command: `node scripts/sajikan.mjs ${port}`,
    port,
    reuseExistingServer: false,
  },
});
