// Tautan "← kembali" yang mengikuti halaman asal. Asal dibawa lewat ?dari=… dan hanya nilai di
// daftar ini (atau mitra-<uuid>) yang diterima, jadi alamat tidak bisa dipakai untuk mengarahkan
// ke situs lain.
export type Peran = "umkm" | "toko";
const ASAL_TETAP = ["beranda", "riwayat", "riwayat-bayar", "tagihan", "toko-mandiri", "notifikasi", "akun", "cari"] as const;
type AsalTetap = (typeof ASAL_TETAP)[number];
// mitra-<id kemitraan>: halaman detail satu toko (UMKM) atau satu UMKM (toko).
export type Asal = AsalTetap | `mitra-${string}`;

const POLA_MITRA = /^mitra-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function bacaAsal(nilai: unknown): Asal | null {
  if (typeof nilai !== "string") return null;
  if ((ASAL_TETAP as readonly string[]).includes(nilai)) return nilai as AsalTetap;
  return POLA_MITRA.test(nilai) ? (nilai as Asal) : null;
}

export function asalMitra(kemitraanId: string): Asal {
  return `mitra-${kemitraanId}`;
}

export function tautanAsal(peran: Peran, asal: Asal | null, bawaan: Asal): { href: string; label: string } {
  const a = asal ?? bawaan;
  if (a.startsWith("mitra-")) {
    const id = a.slice("mitra-".length);
    return peran === "umkm"
      ? { href: `/umkm/kemitraan/${id}`, label: "Detail toko" }
      : { href: `/toko/pengajuan/${id}`, label: "Detail UMKM" };
  }
  if (a === "riwayat") return { href: `/${peran}/riwayat?tab=penjualan`, label: "Riwayat" };
  if (a === "riwayat-bayar") return { href: `/${peran}/riwayat?tab=pembayaran`, label: "Riwayat" };
  if (a === "tagihan") return { href: `/${peran}/tagihan`, label: "Tagihan" };
  if (a === "toko-mandiri" && peran === "umkm") return { href: "/umkm/toko-mandiri", label: "Toko mandiri" };
  if (a === "notifikasi") return { href: `/${peran}/notifikasi`, label: "Notifikasi" };
  if (a === "akun") return { href: `/${peran}/akun`, label: "Akun saya" };
  if (a === "cari") return { href: `/${peran}/cari`, label: peran === "umkm" ? "Cari toko" : "Cari produk" };
  return { href: `/${peran}`, label: "Beranda" };
}

export function denganAsal(href: string, asal: Asal): string {
  return `${href}${href.includes("?") ? "&" : "?"}dari=${asal}`;
}
