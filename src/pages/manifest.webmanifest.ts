import { situs } from '../config/situs';
import { gabungBase } from '../lib/tautan';

const base = import.meta.env.BASE_URL;

export function GET() {
  const ikon = (src: string, sizes: string, purpose = 'any') => ({ src: gabungBase(base, src), sizes, type: 'image/png', purpose });
  const manifest = {
    name: `${situs.nama} — ${situs.slogan}`,
    short_name: situs.nama,
    description: situs.deskripsi,
    lang: situs.bahasa,
    start_url: gabungBase(base, '/'),
    scope: gabungBase(base, '/'),
    display: 'standalone',
    background_color: '#fbfaf7',
    theme_color: '#0b6b63',
    icons: [
      ikon('icons/ikon-192.png', '192x192'),
      ikon('icons/ikon-512.png', '512x512'),
      ikon('icons/ikon-maskable-512.png', '512x512', 'maskable'),
    ],
  };
  return new Response(JSON.stringify(manifest), { headers: { 'Content-Type': 'application/manifest+json' } });
}
