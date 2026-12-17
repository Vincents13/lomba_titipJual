import "server-only";
import { koordinatDariTeks } from "@/lib/format/angka";

// Pembantu bersama Server Action alur v2.

export const PESAN_GAGAL = "Belum tersimpan karena sinyal terputus. Coba lagi; isianmu tidak hilang.";

// Pesan dari database untuk pelanggaran aturan sudah ditulis untuk pengguna.
export function pesanDariDatabase(error: { code?: string; message: string }): string {
  if (error.code === "P0001" || error.code === "22023" || error.code === "23505") return error.message;
  if (error.code === "42501") return "Kamu tidak punya akses untuk melakukan ini.";
  return PESAN_GAGAL;
}

export function bilanganBulat(nilai: unknown): number | undefined {
  if (typeof nilai !== "string") return undefined;
  const t = nilai.replace(/[.\s]/g, "").trim();
  if (!/^\d{1,9}$/.test(t)) return undefined;
  return Number(t);
}

// Lokasi dikirim hanya bila ketiganya terbaca. GPS gagal atau ditolak tidak menghalangi.
export function bacaLokasi(formData: FormData) {
  const lat = koordinatDariTeks(formData.get("lat"));
  const lng = koordinatDariTeks(formData.get("lng"));
  const akurasi = koordinatDariTeks(formData.get("akurasi"));
  if (lat === undefined || lng === undefined || akurasi === undefined) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180 || akurasi < 0) return null;
  return { lat, lng, akurasi };
}

// Tipe hasil `supabase gen types` menandai parameter tanpa nilai bawaan sebagai wajib dan
// tidak boleh null, padahal RPC menerima null untuk lokasi dan catatan.
export function kosong<T>(): T {
  return null as unknown as T;
}

export function teks(nilai: unknown, maks = 500): string | null {
  if (typeof nilai !== "string") return null;
  const t = nilai.trim();
  return t === "" ? null : t.slice(0, maks);
}

// Tanggal hari ini menurut WIB, "YYYY-MM-DD".
export function hariIniWib(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
}

export function tanggalWib(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date(iso));
}
