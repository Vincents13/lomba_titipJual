import "server-only";
import { cache } from "react";
import type { Peran } from "@/lib/auth/peran";
import { buatKlienServer } from "@/server/supabase/server";

export type PerluTanggapan = {
  kemitraanId: string;
  /** Nama pihak lain: toko untuk UMKM, nama usaha untuk toko. */
  nama: string;
  /** "diajukan" = pengajuan baru atau usulan balasan sebelum aktif; "aktif" = usulan perubahan kontrak. */
  status: "diajukan" | "aktif";
  versi: number;
};

/**
 * Kemitraan dengan toko terdaftar yang usulan kontrak terbarunya diajukan pihak lain dan belum
 * dijawab, jadi giliran pengguna ini untuk menyetujui atau menolak. Dipakai untuk titik merah
 * di navigasi dan daftar Perlu dikerjakan di beranda. Kemitraan toko mandiri tidak perlu
 * persetujuan sehingga tidak ikut.
 */
export const kemitraanPerluTanggapan = cache(async (penggunaId: string, peran: Peran): Promise<PerluTanggapan[]> => {
  const db = await buatKlienServer();
  const { data: mitra } = await db
    .from("kemitraan")
    .select("id, status, umkm:umkm!kemitraan_umkm_id_fkey(nama_usaha), toko:toko!kemitraan_toko_id_fkey(nama)")
    .eq(peran === "umkm" ? "umkm_id" : "toko_id", penggunaId)
    .not("toko_id", "is", null)
    .in("status", ["diajukan", "aktif"]);
  if (!mitra?.length) return [];

  const { data: versi } = await db
    .from("kontrak_dengan_status")
    .select("kemitraan_id, versi")
    .in(
      "kemitraan_id",
      mitra.map((m) => m.id),
    )
    .eq("status_versi", "menunggu")
    .neq("diusulkan_oleh", penggunaId);

  const peta = new Map(mitra.map((m) => [m.id, m]));
  return (versi ?? []).flatMap((v) => {
    const m = v.kemitraan_id ? peta.get(v.kemitraan_id) : undefined;
    if (!m) return [];
    return [
      {
        kemitraanId: m.id,
        nama: (peran === "umkm" ? m.toko?.nama : m.umkm?.nama_usaha) ?? "Mitra",
        status: m.status as "diajukan" | "aktif",
        versi: v.versi ?? 1,
      },
    ];
  });
});
