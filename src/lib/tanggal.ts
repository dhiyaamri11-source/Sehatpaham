const fmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** "9 Desember 2026" */
export function tanggalIndonesia(d: Date): string {
  return fmt.format(d);
}

/** "2026-12-09" untuk atribut datetime. */
export function tanggalIso(d: Date): string {
  return d.toISOString().slice(0, 10);
}
