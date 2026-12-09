import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { skemaSumber, skemaTopik, skemaUmum } from './lib/skema';

// Satu berkas YAML = satu topik. Nama berkas menjadi id & alamat halaman.
const topik = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/topik' }),
  schema: skemaTopik,
});

// Daftar dokumen sumber (cermin dari sumber/INDEKS.md).
const sumber = defineCollection({
  loader: file('./src/content/sumber.yaml'),
  schema: skemaSumber,
});

// Informasi lintas-topik: tanda bahaya umum & nomor darurat.
const umum = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/umum' }),
  schema: skemaUmum,
});

export const collections = { topik, sumber, umum };
