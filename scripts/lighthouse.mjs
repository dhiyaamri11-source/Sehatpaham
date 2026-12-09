// Audit Lighthouse (emulasi ponsel + 4G lambat) untuk halaman-halaman utama build saat ini.
// Pemakaian: npm run build:pratinjau && node scripts/lighthouse.mjs [ambangSkor=90]
// Butuh Chrome/Chromium: set CHROME_PATH bila tidak terdeteksi otomatis. Lighthouse diunduh lewat npx.
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const AMBANG = Number(process.argv[2] ?? 90);
const PORT = 4419;
const HALAMAN = ['', 'topik/', 'topik/antibiotik/', 'topik/antibiotik/kuis/', 'progres/', 'guru/demam-anak/smp/', 'cetak/', 'tanda-bahaya/'];
const keluar = mkdtempSync(join(tmpdir(), 'lh-'));
const server = spawn(process.execPath, ['scripts/sajikan.mjs', String(PORT)], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));

let gagal = 0;
try {
  for (const h of HALAMAN) {
    const berkas = join(keluar, (h || 'beranda').replaceAll('/', '_') + '.json');
    execFileSync('npx', ['-y', 'lighthouse@12', `http://localhost:${PORT}/${h}`, '--quiet',
      '--chrome-flags=--headless=new --no-sandbox', '--only-categories=performance,accessibility,best-practices,seo',
      '--output=json', `--output-path=${berkas}`], { stdio: 'ignore' });
    const r = JSON.parse(readFileSync(berkas, 'utf8'));
    const skor = Object.values(r.categories).map((c) => [c.title, Math.round(c.score * 100)]);
    const buruk = skor.filter(([, s]) => s < AMBANG);
    gagal += buruk.length;
    console.log(`${buruk.length ? '✗' : '✓'} /${h}`.padEnd(30), skor.map(([t, s]) => `${t} ${s}`).join(' · '),
      `· LCP ${r.audits['largest-contentful-paint'].displayValue}`);
  }
} finally {
  server.kill();
}
console.log(`Laporan JSON: ${keluar}`);
process.exit(gagal ? 1 : 0);
