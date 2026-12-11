"use server";

// Server Action nota milik UMKM (pembayaran dan revisi hitungan). Memeriksa sesi dan peran sendiri, lalu hanya
// memvalidasi BENTUK isian. Aturan (status nota, pihak nota, nota lunas final, jumlah penuh)
// dijaga public.uang_sudah_diterima, public.belum_diterima, dan public.revisi_hitung_sisa.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adalahUuid } from "@/lib/kemitraan/skema";
import type { Enums } from "@/lib/supabase/database.types";
import { wajibPeran } from "@/server/auth/sesi";
import { buatKlienServer } from "@/server/supabase/server";

export type StatusAksiNota = { pesan?: string; berhasil?: boolean };

const PESAN_GAGAL = "Gagal menyimpan. Periksa koneksi internet, lalu coba lagi.";

// Pesan dari database untuk pelanggaran aturan sudah ditulis untuk pengguna.
function pesanDariDatabase(error: { code?: string; message: string }): string {
  if (error.code === "P0001" || error.code === "22023" || error.code === "23505") return error.message;
  if (error.code === "42501") return "Kamu tidak punya akses untuk melakukan ini.";
  return PESAN_GAGAL;
}

function adalahMetode(nilai: unknown): nilai is Enums<"metode_bayar"> {
  return nilai === "tunai" || nilai === "transfer";
}

function segarkan(notaId: string) {
  revalidatePath(`/umkm/nota/${notaId}`);
  revalidatePath("/umkm/nota");
  revalidatePath("/umkm/titipan");
}

// Dari dibayar_menurut_toko: tanpa metode (tanda bayar toko yang diterima).
// Dari belum dibayar, terlambat, atau bermasalah: metode wajib (dicek database).
export async function uangSudahDiterima(_sebelumnya: StatusAksiNota, formData: FormData): Promise<StatusAksiNota> {
  await wajibPeran("umkm");
  const notaId = formData.get("notaId");
  if (!adalahUuid(notaId)) return { pesan: "Nota tidak ditemukan." };
  const metodeMentah = formData.get("metode");
  if (metodeMentah !== null && metodeMentah !== "" && !adalahMetode(metodeMentah)) {
    return { pesan: "Pilih cara bayar: tunai atau transfer." };
  }
  const metode = adalahMetode(metodeMentah) ? metodeMentah : undefined;

  const supabase = await buatKlienServer();
  const { error } = await supabase.rpc("uang_sudah_diterima", { p_nota_id: notaId, p_metode: metode });
  if (error) return { pesan: pesanDariDatabase(error) };

  segarkan(notaId);
  return { berhasil: true };
}

export async function belumDiterima(_sebelumnya: StatusAksiNota, formData: FormData): Promise<StatusAksiNota> {
  await wajibPeran("umkm");
  const notaId = formData.get("notaId");
  if (!adalahUuid(notaId)) return { pesan: "Nota tidak ditemukan." };
  const alasanMentah = formData.get("alasan");
  const alasan = typeof alasanMentah === "string" && alasanMentah.trim() !== "" ? alasanMentah.trim() : undefined;
  if (alasan && alasan.length > 500) return { pesan: "Alasan paling panjang 500 huruf." };

  const supabase = await buatKlienServer();
  const { error } = await supabase.rpc("belum_diterima", { p_nota_id: notaId, p_alasan: alasan });
  if (error) return { pesan: pesanDariDatabase(error) };

  segarkan(notaId);
  return { berhasil: true };
}

function bilanganBulat(nilai: unknown): number | undefined {
  if (typeof nilai !== "string" || !/^\d{1,9}$/.test(nilai.trim())) return undefined;
  return Number(nilai.trim());
}

// Revisi hitungan: versi baru dari isian per produk. Item yang dibagi (item versi 1), status
// nota, dan versi yang masih berlaku dijaga public.revisi_hitung_sisa.
export async function revisiHitungan(_sebelumnya: StatusAksiNota, formData: FormData): Promise<StatusAksiNota> {
  await wajibPeran("umkm");
  const notaId = formData.get("notaId");
  if (!adalahUuid(notaId)) return { pesan: "Nota tidak ditemukan." };
  const versi = bilanganBulat(formData.get("versi"));
  if (versi === undefined || versi < 1) return { pesan: "Versi nota tidak valid. Muat ulang halaman." };

  const alasanMentah = formData.get("alasan");
  const alasan = typeof alasanMentah === "string" ? alasanMentah.trim() : "";
  if (alasan === "" || alasan.length > 500) return { pesan: "Tulis alasan revisi, paling panjang 500 huruf." };

  const produk = formData.getAll("produk");
  const sisaAkhir = formData.getAll("sisa_akhir");
  const retur = formData.getAll("retur");
  const ditarik = formData.getAll("ditarik");
  if (produk.length === 0) return { pesan: "Isi hitungan setiap produk yang ada di rak." };
  if (sisaAkhir.length !== produk.length || retur.length !== produk.length || ditarik.length !== produk.length) {
    return { pesan: "Isi sisa akhir, retur, dan ditarik untuk setiap produk." };
  }

  const input: Array<{ produk_id: string; sisa_akhir: number; retur: number; ditarik: number }> = [];
  const terlihat = new Set<string>();
  for (let i = 0; i < produk.length; i++) {
    const produkId = produk[i];
    if (!adalahUuid(produkId)) return { pesan: "Isi hitungan setiap produk yang ada di rak." };
    if (terlihat.has(produkId)) return { pesan: "Ada produk yang tercantum lebih dari sekali." };
    terlihat.add(produkId);
    const s = bilanganBulat(sisaAkhir[i]);
    const r = bilanganBulat(retur[i]);
    const d = bilanganBulat(ditarik[i]);
    if (s === undefined || r === undefined || d === undefined) {
      return { pesan: "Sisa akhir, retur, dan ditarik harus bilangan bulat 0 atau lebih." };
    }
    input.push({ produk_id: produkId, sisa_akhir: s, retur: r, ditarik: d });
  }

  const supabase = await buatKlienServer();
  const { data: versiBaru, error } = await supabase.rpc("revisi_hitung_sisa", {
    p_nota_id: notaId,
    p_versi: versi,
    p_input: input,
    p_alasan: alasan,
  });
  if (error || !versiBaru) return { pesan: error ? pesanDariDatabase(error) : PESAN_GAGAL };

  segarkan(notaId);
  redirect(`/umkm/nota/${notaId}?direvisi=${versiBaru}`);
}
