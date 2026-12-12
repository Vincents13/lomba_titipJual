// Alamat dasar untuk tautan di email (konfirmasi akun, atur ulang sandi).
// Alamat resmi (NEXT_PUBLIC_SITE_URL) selalu diutamakan agar tautan tidak bisa diarahkan ke
// domain lain lewat header Origin. Origin hanya dipakai bila alamat resmi kosong (misalnya
// saat pengembangan) dan hanya bila berupa alamat http/https yang sah. Supabase tetap
// menolak alamat yang tidak ada di daftar Redirect URLs.
export function pilihAsalSitus(resmi: string | undefined, origin: string | null): string {
  const bersih = resmi?.trim();
  if (bersih) return bersih.replace(/\/+$/, "");
  if (!origin) return "";
  try {
    const url = new URL(origin);
    return url.protocol === "http:" || url.protocol === "https:" ? url.origin : "";
  } catch {
    return "";
  }
}
