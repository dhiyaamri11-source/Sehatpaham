/**
 * Pembungkus localStorage yang aman: semua akses dibungkus try/catch.
 * Bila penyimpanan diblokir (mode privat, kuota penuh, kebijakan peramban),
 * data disimpan di memori untuk sesi ini saja dan `tersedia()` bernilai false.
 */
const AWALAN = 'sehatpaham:';
const memori = new Map<string, string>();
let statusTersedia: boolean | null = null;

function ruang(): Storage | null {
  try {
    return typeof globalThis.localStorage === 'undefined' ? null : globalThis.localStorage;
  } catch {
    return null;
  }
}

export function tersedia(): boolean {
  if (statusTersedia !== null) return statusTersedia;
  try {
    const s = ruang();
    if (!s) return (statusTersedia = false);
    const uji = `${AWALAN}__uji__`;
    s.setItem(uji, '1');
    s.removeItem(uji);
    return (statusTersedia = true);
  } catch {
    return (statusTersedia = false);
  }
}

export function baca<T>(kunci: string, bawaan: T): T {
  const k = AWALAN + kunci;
  let mentah: string | null | undefined;
  try {
    mentah = tersedia() ? ruang()!.getItem(k) : memori.get(k);
  } catch {
    mentah = memori.get(k);
  }
  if (mentah == null) return bawaan;
  try {
    return JSON.parse(mentah) as T;
  } catch {
    return bawaan; // data rusak → pakai bawaan, jangan sampai halaman error
  }
}

export function simpan<T>(kunci: string, nilai: T): boolean {
  const k = AWALAN + kunci;
  const mentah = JSON.stringify(nilai);
  memori.set(k, mentah);
  try {
    if (!tersedia()) return false;
    ruang()!.setItem(k, mentah);
    return true;
  } catch {
    return false;
  }
}

export function hapus(kunci: string): void {
  const k = AWALAN + kunci;
  memori.delete(k);
  try {
    if (tersedia()) ruang()!.removeItem(k);
  } catch {
    /* abaikan */
  }
}

/** Hanya untuk tes. */
export function _setUlang(): void {
  memori.clear();
  statusTersedia = null;
}
