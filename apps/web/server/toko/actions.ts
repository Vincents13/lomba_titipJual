"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { KATEGORI_PRODUK, JADWAL_SETOR, KAPASITAS_RAK } from "@/lib/profil/pilihan";
import { wajibPeran } from "@/server/auth/sesi";
import { buatKlienServer } from "@/server/supabase/server";

export type StatusAturan = { pesan?: string; berhasil?: boolean };

const skema = z.object({
  menerima: z.boolean(),
  kategori: z.array(z.enum(KATEGORI_PRODUK)).min(1),
  komisi: z.number().int().min(0).max(90).nullable(),
  jadwal: z.enum(JADWAL_SETOR).nullable(),
  kapasitas: z.enum(KAPASITAS_RAK).nullable(),
  jam: z.string().trim().max(120),
  retur: z.string().trim().max(1000),
  pengunjung: z.array(z.string().trim().min(1).max(80)).max(20),
});

export async function simpanAturanToko(_awal: StatusAturan, form: FormData): Promise<StatusAturan> {
  const pengguna = await wajibPeran("toko");
  const komisi = String(form.get("komisi") ?? "").trim();
  const hasil = skema.safeParse({
    menerima: form.get("menerima") === "on",
    kategori: form.getAll("kategori"),
    komisi: komisi === "" ? null : Number(komisi),
    jadwal: form.get("jadwal") || null,
    kapasitas: form.get("kapasitas") || null,
    jam: String(form.get("jam") ?? ""),
    retur: String(form.get("retur") ?? ""),
    pengunjung: [...new Set(String(form.get("pengunjung") ?? "").split(",").map(v => v.trim()).filter(Boolean))],
  });
  if (!hasil.success) return { pesan: "Periksa kategori, komisi dan panjang isian." };
  const d = hasil.data;
  const db = await buatKlienServer();
  const { data, error } = await db.from("toko").update({
    menerima_titipan: d.menerima, kategori_diterima: d.kategori,
    komisi_persen: d.komisi, jadwal_setor: d.jadwal, kapasitas_rak: d.kapasitas,
    jam_buka: d.jam || null, aturan_retur: d.retur || null, tipe_pengunjung: d.pengunjung,
  }).eq("id", pengguna.id).select("id").single();
  if (error || !data) return { pesan: "Aturan toko gagal disimpan. Coba lagi." };
  revalidatePath("/toko", "layout");
  revalidatePath("/umkm/cari", "layout");
  return { berhasil: true, pesan: "Aturan toko berhasil disimpan." };
}
