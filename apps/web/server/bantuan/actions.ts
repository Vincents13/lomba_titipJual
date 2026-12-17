"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adalahTopik } from "@/lib/bantuan/layanan";
import { wajibAdmin, wajibMasuk } from "@/server/auth/sesi";
import { buatKlienServer } from "@/server/supabase/server";

export type HasilPesan = { pesan?: string; berhasil?: boolean; kunci?: number };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function bacaIsi(form: FormData) {
  return String(form.get("isi") ?? "").trim().slice(0, 2000);
}

// Lampiran: jalur "<id pengirim>/<uuid>.<ext>" di bucket lampiran-bantuan. Database memeriksa
// ulang pemilik folder dan keberadaan berkasnya.
const JALUR_LAMPIRAN = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp|mp4|webm|mov)$/i;

function bacaLampiran(form: FormData): { p_lampiran_path?: string; p_lampiran_jenis?: string } | null {
  const path = String(form.get("lampiranPath") ?? "");
  const jenis = String(form.get("lampiranJenis") ?? "");
  if (!path && !jenis) return {};
  if (!JALUR_LAMPIRAN.test(path) || (jenis !== "gambar" && jenis !== "video")) return null;
  return { p_lampiran_path: path, p_lampiran_jenis: jenis };
}

function pesanGalat(error: { code?: string; message: string }) {
  if (error.code === "P0001" || error.code === "22023") return error.message;
  if (error.code === "42501") return "Kamu tidak punya akses untuk mengirim pesan ini.";
  if (error.code === "P0002") return "Percakapan tidak ditemukan.";
  return "Pesan gagal terkirim. Periksa koneksi, lalu coba lagi.";
}

// Pengguna memulai pertanyaan baru: pilih topik dan tulis pesan pertama.
export async function mulaiPercakapan(_s: HasilPesan, form: FormData): Promise<HasilPesan> {
  await wajibMasuk();
  const topik = String(form.get("topik") ?? "");
  if (!adalahTopik(topik)) return { pesan: "Pilih topik pertanyaan dulu." };
  const isi = bacaIsi(form);
  const lampiran = bacaLampiran(form);
  if (!lampiran) return { pesan: "Lampiran tidak dikenal. Unggah ulang." };
  if (!isi && !lampiran.p_lampiran_path) return { pesan: "Tulis pertanyaanmu atau lampirkan foto/video." };
  const db = await buatKlienServer();
  const { data, error } = await db.rpc("mulai_percakapan_bantuan", { p_topik: topik, p_isi: isi, ...lampiran });
  if (error || !data) return { pesan: error ? pesanGalat(error) : "Pesan gagal terkirim." };
  revalidatePath("/bantuan/chat", "layout");
  redirect(`/bantuan/chat/${data}`);
}

// Pengguna menambah pesan ke percakapannya.
export async function kirimPesanBantuan(_s: HasilPesan, form: FormData): Promise<HasilPesan> {
  await wajibMasuk();
  const id = String(form.get("percakapanId") ?? "");
  if (!UUID.test(id)) return { pesan: "Percakapan tidak dikenal." };
  const isi = bacaIsi(form);
  const lampiran = bacaLampiran(form);
  if (!lampiran) return { pesan: "Lampiran tidak dikenal. Unggah ulang." };
  if (!isi && !lampiran.p_lampiran_path) return { pesan: "Tulis pesanmu atau lampirkan foto/video." };
  const db = await buatKlienServer();
  const { error } = await db.rpc("kirim_pesan_bantuan", { p_percakapan_id: id, p_isi: isi, ...lampiran });
  if (error) return { pesan: pesanGalat(error) };
  revalidatePath(`/bantuan/chat/${id}`);
  return { berhasil: true, kunci: Date.now() };
}

// Admin membalas satu percakapan.
export async function balasPesanBantuan(_s: HasilPesan, form: FormData): Promise<HasilPesan> {
  await wajibAdmin();
  const id = String(form.get("percakapanId") ?? "");
  if (!UUID.test(id)) return { pesan: "Percakapan tidak dikenal." };
  const isi = bacaIsi(form);
  const lampiran = bacaLampiran(form);
  if (!lampiran) return { pesan: "Lampiran tidak dikenal. Unggah ulang." };
  if (!isi && !lampiran.p_lampiran_path) return { pesan: "Tulis balasan atau lampirkan foto/video." };
  const db = await buatKlienServer();
  const { error } = await db.rpc("balas_pesan_bantuan", { p_percakapan_id: id, p_isi: isi, ...lampiran });
  if (error) return { pesan: pesanGalat(error) };
  revalidatePath(`/admin/bantuan/${id}`);
  revalidatePath("/admin/bantuan");
  return { berhasil: true, kunci: Date.now() };
}

// Admin atau pemilik menandai percakapan selesai.
export async function selesaikanPercakapan(form: FormData): Promise<void> {
  await wajibMasuk();
  const id = String(form.get("percakapanId") ?? "");
  if (!UUID.test(id)) return;
  const db = await buatKlienServer();
  await db.rpc("selesaikan_percakapan_bantuan", { p_percakapan_id: id });
  revalidatePath(`/bantuan/chat/${id}`);
  revalidatePath(`/admin/bantuan/${id}`);
  revalidatePath("/admin/bantuan");
  revalidatePath("/bantuan/chat", "layout");
}
