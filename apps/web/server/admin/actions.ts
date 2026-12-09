"use server";

import { revalidatePath } from "next/cache";
import { definisiPengaturan, bacaNilai } from "@/lib/admin/pengaturan";
import { pesanDariRpc, UUID } from "@/lib/admin/laporan";
import { wajibAdmin } from "@/server/auth/sesi";
import { buatKlienServer } from "@/server/supabase/server";

export type HasilAksiAdmin = { pesan?: string; berhasil?: string };

const GAGAL = "Gagal menyimpan. Coba lagi.";

function teks(form: FormData, kunci: string) {
  const nilai = form.get(kunci);
  return typeof nilai === "string" ? nilai.trim() : "";
}

// Setujui atau tolak permintaan verifikasi. Foto KTP langsung dihapus dari Storage.
export async function putuskanVerifikasi(_s: HasilAksiAdmin, form: FormData): Promise<HasilAksiAdmin> {
  await wajibAdmin();
  const id = teks(form, "id");
  const setuju = teks(form, "keputusan") === "setuju";
  const alasan = teks(form, "alasan").slice(0, 500);
  if (!UUID.test(id)) return { pesan: "Permintaan tidak dikenal." };
  if (!setuju && !alasan) return { pesan: "Tulis alasan penolakan agar pengguna tahu yang harus diperbaiki." };

  const db = await buatKlienServer();
  const { data: jalurKtp, error } = await db.rpc("putuskan_verifikasi", {
    p_id: id,
    p_setuju: setuju,
    p_alasan: alasan || undefined,
  });
  if (error) return { pesan: pesanDariRpc(error, GAGAL) };

  if (jalurKtp) {
    const { error: galatHapus } = await db.storage.from("ktp").remove([jalurKtp]);
    if (galatHapus) console.error("[admin] foto KTP gagal dihapus:", jalurKtp, galatHapus.message);
  }
  revalidatePath("/admin", "layout");
  return { berhasil: setuju ? "Disetujui. Foto KTP sudah dihapus." : "Ditolak. Foto KTP sudah dihapus." };
}

export async function cabutVerifikasi(_s: HasilAksiAdmin, form: FormData): Promise<HasilAksiAdmin> {
  await wajibAdmin();
  const penggunaId = teks(form, "penggunaId");
  const alasan = teks(form, "alasan").slice(0, 500);
  if (!UUID.test(penggunaId)) return { pesan: "Akun tidak dikenal." };
  if (!alasan) return { pesan: "Tulis alasan pencabutan." };

  const db = await buatKlienServer();
  const { error } = await db.rpc("cabut_verifikasi", { p_pengguna_id: penggunaId, p_alasan: alasan });
  if (error) return { pesan: pesanDariRpc(error, GAGAL) };
  revalidatePath("/admin", "layout");
  return { berhasil: "Lencana dicabut." };
}

export async function tanganiLaporan(_s: HasilAksiAdmin, form: FormData): Promise<HasilAksiAdmin> {
  await wajibAdmin();
  const id = teks(form, "id");
  const status = teks(form, "status");
  const catatan = teks(form, "catatan").slice(0, 500);
  if (!UUID.test(id)) return { pesan: "Laporan tidak dikenal." };
  if (status !== "ditindaklanjuti" && status !== "diabaikan") return { pesan: "Pilih tindakan." };

  const db = await buatKlienServer();
  const { error } = await db.rpc("tangani_laporan", {
    p_id: id,
    p_status: status,
    p_catatan: catatan || undefined,
  });
  if (error) return { pesan: pesanDariRpc(error, GAGAL) };
  revalidatePath("/admin", "layout");
  return { berhasil: status === "ditindaklanjuti" ? "Ditandai ditindaklanjuti." : "Ditandai diabaikan." };
}

export async function ubahPengaturan(_s: HasilAksiAdmin, form: FormData): Promise<HasilAksiAdmin> {
  await wajibAdmin();
  const def = definisiPengaturan(teks(form, "kunci"));
  if (!def) return { pesan: "Pengaturan tidak dikenal." };
  const hasil = bacaNilai(def, form);
  if (!hasil.ok) return { pesan: hasil.galat };

  const db = await buatKlienServer();
  const { error } = await db.rpc("ubah_pengaturan", { p_kunci: def.kunci, p_nilai: hasil.nilai as never });
  if (error) return { pesan: pesanDariRpc(error, GAGAL) };
  revalidatePath("/admin", "layout");
  return { berhasil: "Tersimpan." };
}
