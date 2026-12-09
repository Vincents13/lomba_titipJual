import "server-only";

import { adalahUuid } from "@/lib/kemitraan/skema";
import type { StatusKemitraan } from "@/lib/kemitraan/format";
import { ambilVersi, ringkasVersi, type VersiKontrak } from "@/server/kemitraan/queries";
import { buatKlienServer } from "@/server/supabase/server";

// Toko mandiri dan kesepakatan catatannya. Hanya UMKM pembuatnya yang bisa membaca (RLS),
// jadi kueri ini tidak perlu menyaring pemilik secara manual.

export type TokoMandiri = {
  id: string;
  nama: string;
  namaPemilik: string;
  noWa: string;
  alamat: string;
  catatan: string;
  adaLokasi: boolean;
};

export type KemitraanMandiri = {
  id: string;
  status: StatusKemitraan;
  dibuatPada: string;
  diakhiriPada: string | null;
  toko: TokoMandiri;
  versi: VersiKontrak[];
  berlaku: VersiKontrak | null;
};

const KOLOM =
  "id, status, dibuat_pada, diakhiri_pada, " +
  "toko_mandiri:toko_mandiri_id(id, nama, nama_pemilik, no_wa, alamat, catatan, lokasi)";

type Baris = {
  id: string;
  status: string;
  dibuat_pada: string;
  diakhiri_pada: string | null;
  toko_mandiri: unknown;
};

type BarisToko = {
  id: string;
  nama: string;
  nama_pemilik: string | null;
  no_wa: string | null;
  alamat: string | null;
  catatan: string | null;
  lokasi: unknown;
};

function petaToko(nilai: unknown): TokoMandiri {
  const t = (Array.isArray(nilai) ? nilai[0] : nilai) as BarisToko;
  return {
    id: t.id,
    nama: t.nama,
    namaPemilik: t.nama_pemilik ?? "",
    noWa: t.no_wa ?? "",
    alamat: t.alamat ?? "",
    catatan: t.catatan ?? "",
    adaLokasi: t.lokasi != null,
  };
}

async function lengkapi(baris: Baris[]): Promise<KemitraanMandiri[]> {
  const versiPer = await ambilVersi(baris.map((b) => b.id));
  return baris.map((b) => {
    const versi = versiPer.get(b.id) ?? [];
    return {
      id: b.id,
      status: b.status as StatusKemitraan,
      dibuatPada: b.dibuat_pada,
      diakhiriPada: b.diakhiri_pada,
      toko: petaToko(b.toko_mandiri),
      versi,
      berlaku: ringkasVersi(versi).berlaku,
    };
  });
}

// Semua toko mandiri UMKM ini: yang aktif lebih dulu, lalu yang sudah berakhir.
export async function daftarTokoMandiri(umkmId: string): Promise<KemitraanMandiri[]> {
  const supabase = await buatKlienServer();
  const { data } = await supabase
    .from("kemitraan")
    .select(KOLOM)
    .eq("umkm_id", umkmId)
    .not("toko_mandiri_id", "is", null)
    .order("status")
    .order("diubah_pada", { ascending: false })
    .limit(200);
  return lengkapi((data ?? []) as unknown as Baris[]);
}

export async function ambilKemitraanMandiri(id: string): Promise<KemitraanMandiri | null> {
  if (!adalahUuid(id)) return null;
  const supabase = await buatKlienServer();
  const { data } = await supabase
    .from("kemitraan")
    .select(KOLOM)
    .eq("id", id)
    .not("toko_mandiri_id", "is", null)
    .maybeSingle();
  if (!data) return null;
  const [hasil] = await lengkapi([data as unknown as Baris]);
  return hasil ?? null;
}
