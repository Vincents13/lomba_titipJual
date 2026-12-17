// Filter katalog (Jelajah, Cari toko, Cari produk) dari parameter URL. Semua nilai divalidasi di
// sini supaya halaman server tidak pernah memakai isian URL mentah.
import { JENIS_TOKO, KATEGORI_PRODUK, type JenisToko } from "@/lib/profil/pilihan";

type Param = Record<string, string | string[] | undefined>;

export const URUT_TOKO = ["relevan", "terdekat", "laku", "komisi"] as const;
export const URUT_PRODUK = ["laku", "termurah", "termahal", "terbaru"] as const;
// Rentang slider filter. `semua` adalah posisi slider yang berarti "tanpa batas" (tidak masuk URL).
export const SLIDER_RATING = { min: 0, maks: 95, langkah: 5, semua: 0 } as const; // laku ≥ n%
export const SLIDER_RADIUS = { min: 1, maks: 26, langkah: 1, semua: 26 } as const; // jarak ≤ n km (1–25)
export const SLIDER_KOMISI = { min: 5, maks: 55, langkah: 5, semua: 55 } as const; // komisi ≤ n% (5–50)

function bulat(v: string | undefined, min: number, maks: number): number | undefined {
  if (!v || !/^\d+$/.test(v)) return undefined;
  const n = Number(v);
  return n >= min && n <= maks ? n : undefined;
}

export type FilterKatalog = {
  q: string;
  kategori?: (typeof KATEGORI_PRODUK)[number];
  kota?: string;
  rating?: number;
  verif: boolean;
  // Toko
  jenis?: JenisToko;
  komisiMaks?: number;
  radius?: number;
  lat?: number;
  lng?: number;
  menerima: boolean;
  urutToko: (typeof URUT_TOKO)[number];
  // Produk
  hargaMin?: number;
  hargaMaks?: number;
  merintis: boolean;
  cocok: boolean;
  urutProduk: (typeof URUT_PRODUK)[number];
};

function satu(p: Param, k: string): string | undefined {
  const v = p[k];
  return typeof v === "string" ? v : undefined;
}

function angka(v: string | undefined, min: number, maks: number): number | undefined {
  if (!v || !/^-?\d+(\.\d+)?$/.test(v)) return undefined;
  const n = Number(v);
  return n >= min && n <= maks ? n : undefined;
}

// Kata kunci aman untuk filter ilike PostgREST: tanpa karakter khusus.
export function bersihkanKata(q: string | undefined): string {
  return (q ?? "").trim().slice(0, 80).replace(/[\\%_*,()."':]/g, " ").replace(/\s+/g, " ").trim();
}

export function bacaFilter(p: Param): FilterKatalog {
  const lat = angka(satu(p, "lat"), -90, 90);
  const lng = angka(satu(p, "lng"), -180, 180);
  const urutToko = URUT_TOKO.find((u) => u === satu(p, "urut")) ?? "relevan";
  const urutProduk = URUT_PRODUK.find((u) => u === satu(p, "urut")) ?? "laku";
  const kota = bersihkanKata(satu(p, "kota")).slice(0, 40) || undefined;
  return {
    q: bersihkanKata(satu(p, "q")),
    kategori: KATEGORI_PRODUK.find((k) => k === satu(p, "kategori")),
    kota,
    rating: bulat(satu(p, "rating"), 1, 100),
    verif: satu(p, "verif") === "1",
    jenis: JENIS_TOKO.find((j) => j === satu(p, "jenis")),
    komisiMaks: bulat(satu(p, "komisi"), 1, 90),
    radius: bulat(satu(p, "radius"), 1, 25),
    lat: lat !== undefined && lng !== undefined ? lat : undefined,
    lng: lat !== undefined && lng !== undefined ? lng : undefined,
    menerima: satu(p, "menerima") === "1",
    urutToko,
    urutProduk,
    hargaMin: angka(satu(p, "hmin"), 0, 10_000_000),
    hargaMaks: angka(satu(p, "hmaks"), 0, 10_000_000),
    merintis: satu(p, "merintis") === "1",
    cocok: satu(p, "cocok") === "1",
  };
}

// Jumlah filter aktif (untuk lencana tombol Filter), tanpa kata kunci dan urutan.
export function jumlahFilter(f: FilterKatalog): number {
  return [f.kategori, f.kota, f.rating, f.verif || undefined, f.jenis, f.komisiMaks, f.radius,
    f.menerima || undefined, f.hargaMin, f.hargaMaks, f.merintis || undefined, f.cocok || undefined]
    .filter((v) => v !== undefined).length;
}

// Jarak garis lurus (haversine) dalam km.
export function jarakKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const r = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(h));
}

export function teksJarak(km: number): string {
  return km < 1 ? `${Math.max(50, Math.round((km * 1000) / 50) * 50)} m` : `${km.toLocaleString("id-ID", { maximumFractionDigits: 1 })} km`;
}
