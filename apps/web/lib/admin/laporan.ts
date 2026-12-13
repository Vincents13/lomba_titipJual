// Pilihan alasan laporan profil. Nilainya sama dengan enum public.alasan_laporan.
export const ALASAN_LAPORAN = [
  "alamat_salah",
  "tutup_permanen",
  "data_palsu",
  "perilaku_buruk",
  "lainnya",
] as const;
export type AlasanLaporan = (typeof ALASAN_LAPORAN)[number];

export const LABEL_ALASAN_LAPORAN: Record<AlasanLaporan, string> = {
  alamat_salah: "Alamat atau lokasi salah",
  tutup_permanen: "Sudah tutup permanen",
  data_palsu: "Data atau foto palsu",
  perilaku_buruk: "Tidak menepati kesepakatan",
  lainnya: "Lainnya",
};

export function adalahAlasanLaporan(nilai: unknown): nilai is AlasanLaporan {
  return typeof nilai === "string" && (ALASAN_LAPORAN as readonly string[]).includes(nilai);
}

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Pesan dari fungsi database yang aman ditampilkan apa adanya (sudah berbahasa Indonesia).
export function pesanDariRpc(galat: { code?: string; message: string } | null, cadangan: string): string {
  if (!galat || !["22023", "42501", "P0002"].includes(galat.code ?? "")) return cadangan;
  // Galat hak akses bawaan Postgres berbahasa Inggris; ganti dengan pesan umum.
  if (galat.message.startsWith("permission denied")) return cadangan;
  return galat.message;
}
