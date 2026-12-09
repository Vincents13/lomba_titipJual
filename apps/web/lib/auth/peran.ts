export const DAFTAR_PERAN = ["umkm", "toko"] as const;

export type Peran = (typeof DAFTAR_PERAN)[number];

export const LABEL_PERAN: Record<Peran, string> = {
  umkm: "UMKM",
  toko: "Toko",
};

export function adalahPeran(nilai: unknown): nilai is Peran {
  return typeof nilai === "string" && (DAFTAR_PERAN as readonly string[]).includes(nilai);
}

export function berandaUntuk(peran: Peran | null): string {
  return peran ? `/${peran}` : "/pilih-peran";
}

// Hanya menerima jalur internal seperti "/umkm/nota". Menolak "//situs-lain",
// garis miring terbalik, dan karakter kontrol yang dapat dibaca browser sebagai
// alamat situs lain (pengalihan terbuka).
export function amankanLanjut(nilai: string | null | undefined): string | null {
  if (!nilai || nilai.length > 512) return null;
  if (!nilai.startsWith("/") || nilai.startsWith("//")) return null;
  if (nilai.includes("\\")) return null;
  if (/[\u0000-\u001F\u007F]/.test(nilai)) return null;
  return nilai;
}
