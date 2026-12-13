"use server";

import { revalidatePath } from "next/cache";
import { pesanDariRpc, adalahAlasanLaporan, UUID } from "@/lib/admin/laporan";
import { wajibMasuk } from "@/server/auth/sesi";
import { hapusFoto, periksaFoto, unggahFoto } from "@/server/storage/foto";
import { buatKlienServer } from "@/server/supabase/server";

export type HasilVerifikasi = { pesan?: string; galatKtp?: string; galatSetuju?: string; berhasil?: boolean };

// Pengguna mengunggah foto KTP ke bucket privat, lalu mengajukan verifikasi.
// Bila pengajuan ditolak database, foto yang baru diunggah langsung dihapus lagi.
export async function ajukanVerifikasi(_s: HasilVerifikasi, form: FormData): Promise<HasilVerifikasi> {
  const pengguna = await wajibMasuk();
  if (!pengguna.peran) return { pesan: "Lengkapi profil usaha atau toko dulu." };

  const setuju = form.get("setuju") === "1";
  const foto = await periksaFoto(form.get("ktp"));
  const galatKtp =
    foto.status === "kosong" ? "Pilih atau foto KTP-mu." : foto.status === "galat" ? foto.galat : undefined;
  const galatSetuju = setuju ? undefined : "Centang persetujuan pemeriksaan KTP.";
  if (galatKtp || galatSetuju || foto.status !== "ok") return { galatKtp, galatSetuju };

  const db = await buatKlienServer();
  const jalur = await unggahFoto(db, "ktp", pengguna.id, foto);
  if (!jalur) return { pesan: "Foto KTP gagal diunggah. Periksa sinyal, lalu coba lagi." };

  const { error } = await db.rpc("ajukan_verifikasi", { p_ktp_path: jalur });
  if (error) {
    await hapusFoto(db, "ktp", jalur);
    return { pesan: pesanDariRpc(error, "Pengajuan gagal dikirim. Coba lagi.") };
  }

  revalidatePath(`/${pengguna.peran}/akun`, "layout");
  return { berhasil: true };
}

// `nilai` dikembalikan saat gagal agar alasan dan catatan tidak hilang (React mengosongkan form
// setelah setiap aksi).
export type HasilLaporan = { pesan?: string; berhasil?: boolean; nilai?: { alasan: string; catatan: string } };

// Laporan profil UMKM/toko. Terlapor tidak pernah melihat laporan maupun pelapornya.
export async function laporkanProfil(_s: HasilLaporan, form: FormData): Promise<HasilLaporan> {
  await wajibMasuk();
  const terlapor = String(form.get("terlapor") ?? "");
  const alasan = form.get("alasan");
  const catatan = String(form.get("catatan") ?? "").trim().slice(0, 500);
  const nilai = { alasan: typeof alasan === "string" ? alasan : "", catatan };
  if (!UUID.test(terlapor)) return { pesan: "Profil tidak dikenal.", nilai };
  if (!adalahAlasanLaporan(alasan)) return { pesan: "Pilih alasan laporan.", nilai };

  const db = await buatKlienServer();
  const { error } = await db.rpc("laporkan_profil", {
    p_terlapor_id: terlapor,
    p_alasan: alasan,
    p_catatan: catatan || undefined,
  });
  if (error) return { pesan: pesanDariRpc(error, "Laporan gagal dikirim. Coba lagi."), nilai };
  return { berhasil: true };
}
