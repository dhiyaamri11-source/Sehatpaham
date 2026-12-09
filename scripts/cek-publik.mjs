// Memastikan build PUBLIK (dist/) tidak memuat konten yang belum berstatus "terbit".
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';

const AKAR = new URL('..', import.meta.url).pathname;
const DIST = join(AKAR, 'dist');
if (!existsSync(DIST)) { console.error('dist/ belum ada. Jalankan `npm run build` dulu.'); process.exit(2); }

const galat = [];
const topikDir = join(AKAR, 'src/content/topik');
for (const f of readdirSync(topikDir).filter((x) => x.endsWith('.yaml'))) {
  const id = f.replace(/\.yaml$/, '');
  const { status } = parse(readFileSync(join(topikDir, f), 'utf8'));
  const ada = existsSync(join(DIST, 'topik', id));
  if (status !== 'terbit' && ada) galat.push(`topik "${id}" berstatus ${status} tetapi ikut ter-build`);
  if (status === 'terbit' && !ada) galat.push(`topik "${id}" berstatus terbit tetapi tidak ter-build`);
  if (status !== 'terbit') {
    const jejak = [`data-topik="${id}"`, `/topik/${id}/`, `data-kartu=`, `"${id}":{`, `data-baris-topik="${id}"`];
    for (const html of semuaHtml(DIST)) {
      const s = readFileSync(html, 'utf8');
      for (const j of jejak) if (s.includes(j)) galat.push(`jejak topik "${id}" (${j}, status ${status}) muncul di ${html.slice(DIST.length)}`);
    }
  }
}
for (const html of semuaHtml(DIST)) {
  const s = readFileSync(html, 'utf8');
  if (s.includes('Mode pratinjau')) galat.push(`${html.slice(DIST.length)} memuat pita "Mode pratinjau"`);
  if (/TIDAK DITEMUKAN/.test(s)) galat.push(`${html.slice(DIST.length)} memuat penanda TIDAK DITEMUKAN`);
}

function semuaHtml(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? semuaHtml(p) : p.endsWith('.html') ? [p] : [];
  });
}

if (galat.length) { console.error(`Build publik bocor:\n  • ${galat.join('\n  • ')}`); process.exit(1); }
console.log('✓ Build publik hanya memuat konten berstatus "terbit".');
