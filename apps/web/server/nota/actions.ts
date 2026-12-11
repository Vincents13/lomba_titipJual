"use server";

// Server Action pembayaran nota milik UMKM. Memeriksa sesi dan peran sendiri, lalu hanya
// memvalidasi BENTUK isian. Aturan (status nota, pihak nota, nota lunas final, jumlah penuh)
// dijaga public.uang_sudah_diterima dan public.belum_diterima.

import { revalidatePath } from "next/cache";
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
