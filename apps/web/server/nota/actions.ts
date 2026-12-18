"use server";

// Server Action nota. UMKM: pembayaran dan revisi hitungan. Toko: konfirmasi, sanggah, dan tandai bayar.
// Memeriksa sesi dan peran sendiri, lalu hanya memvalidasi BENTUK isian. Aturan (status nota,
// pihak nota, versi berlaku, nota lunas final, jumlah penuh) dijaga RPC di database.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adalahUuid } from "@/lib/kemitraan/skema";
import type { Enums } from "@/lib/supabase/database.types";
import { wajibPeran } from "@/server/auth/sesi";
import { unggahBukti } from "@/server/storage/bukti";
import { periksaFoto } from "@/server/storage/foto";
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
  revalidatePath("/umkm/tagihan");
  revalidatePath("/umkm");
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
  const { error } = await supabase.rpc("terima_tagihan", { p_nota_id: notaId, p_metode: metode });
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
  const { error } = await supabase.rpc("tolak_bayar_tagihan", { p_nota_id: notaId, p_alasan: alasan });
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

// ---------------------------------------------------------------------------
// Toko: konfirmasi dan sanggah
// ---------------------------------------------------------------------------

function segarkanToko(notaId: string) {
  revalidatePath(`/toko/nota/${notaId}`);
  revalidatePath("/toko/setoran");
  revalidatePath("/toko");
  segarkan(notaId);
}

function bacaNotaVersi(formData: FormData): { notaId: string; versi: number } | { pesan: string } {
  const notaId = formData.get("notaId");
  if (!adalahUuid(notaId)) return { pesan: "Nota tidak ditemukan." };
  const versi = bilanganBulat(formData.get("versi"));
  if (versi === undefined || versi < 1) return { pesan: "Versi nota tidak valid. Muat ulang halaman." };
  return { notaId, versi };
}

export async function konfirmasiNota(_sebelumnya: StatusAksiNota, formData: FormData): Promise<StatusAksiNota> {
  await wajibPeran("toko");
  const isian = bacaNotaVersi(formData);
  if ("pesan" in isian) return isian;

  const supabase = await buatKlienServer();
  const { error } = await supabase.rpc("konfirmasi_nota", { p_nota_id: isian.notaId, p_versi: isian.versi });
  if (error) return { pesan: pesanDariDatabase(error) };

  segarkanToko(isian.notaId);
  redirect(`/toko/nota/${isian.notaId}?dikonfirmasi=1`);
}

// Sanggah dari lembar "Ada yang tidak sesuai". Database hanya menyimpan satu teks alasan, jadi
// alasan dirangkai di sini dari sisa menurut toko per produk dan catatan. Nama produk dan sisa
// versi UMKM dibaca dari nota_input versi yang dilihat toko, bukan dari isian browser.
export async function sanggahNota(_sebelumnya: StatusAksiNota, formData: FormData): Promise<StatusAksiNota> {
  await wajibPeran("toko");
  const isian = bacaNotaVersi(formData);
  if ("pesan" in isian) return isian;

  const catatanMentah = formData.get("catatan");
  const catatan = typeof catatanMentah === "string" ? catatanMentah.trim() : "";
  if (catatan.length > 500) return { pesan: "Catatan terlalu panjang." };

  const produk = formData.getAll("produk");
  const sisa = formData.getAll("sisa");
  if (sisa.length !== produk.length) return { pesan: "Isi jumlah belum laku untuk setiap produk." };
  const menurutToko = new Map<string, number>();
  for (let i = 0; i < produk.length; i++) {
    const produkId = produk[i];
    const nilai = bilanganBulat(sisa[i]);
    if (!adalahUuid(produkId) || nilai === undefined) {
      return { pesan: "Jumlah belum laku harus bilangan bulat 0 atau lebih." };
    }
    if (menurutToko.has(produkId)) return { pesan: "Ada produk yang tercantum lebih dari sekali." };
    menurutToko.set(produkId, nilai);
  }

  const supabase = await buatKlienServer();
  const { data: versi } = await supabase
    .from("nota_versi")
    .select("id")
    .eq("nota_id", isian.notaId)
    .eq("versi", isian.versi)
    .maybeSingle();
  if (!versi) return { pesan: "Nota tidak ditemukan." };
  const { data: input, error: galatInput } = await supabase
    .from("nota_input")
    .select("sisa_akhir, retur, ditarik, produk:produk!nota_input_produk_id_fkey(id, nama)")
    .eq("nota_versi_id", versi.id);
  if (galatInput || !input) return { pesan: PESAN_GAGAL };

  const kalimat: string[] = [];
  for (const i of [...input].sort((x, y) => (x.produk?.nama ?? "").localeCompare(y.produk?.nama ?? "", "id"))) {
    const toko = i.produk ? menurutToko.get(i.produk.id) : undefined;
    const kembali = i.sisa_akhir + i.retur + i.ditarik;
    if (toko !== undefined && toko !== kembali) {
      kalimat.push(`${i.produk?.nama ?? "Produk"}: belum laku (masih di rak + dibawa pulang) menurut toko ${toko}, versi UMKM ${kembali}.`);
    }
  }
  // Titik di akhir catatan dibuang agar tidak menjadi "..".
  const catatanBersih = catatan.replace(/[.\s]+$/, "");
  if (catatanBersih) kalimat.push(`Catatan: ${catatanBersih}.`);
  if (kalimat.length === 0) return { pesan: "Ubah jumlah belum laku atau tulis catatan dulu." };
  const alasan = kalimat.join(" ");
  if (alasan.length > 500) return { pesan: "Catatan terlalu panjang." };

  const { error } = await supabase.rpc("sanggah_nota", {
    p_nota_id: isian.notaId,
    p_versi: isian.versi,
    p_alasan: alasan,
  });
  if (error) return { pesan: pesanDariDatabase(error) };

  segarkanToko(isian.notaId);
  redirect(`/toko/nota/${isian.notaId}?disanggah=1`);
}

// ---------------------------------------------------------------------------
// Toko: tandai sudah dibayar
// ---------------------------------------------------------------------------

export type StatusBayar = { pesan?: string; galatBukti?: string };

// Bukti hanya untuk transfer dan opsional. Diunggah lebih dulu karena RPC memeriksa bahwa
// file sudah ada di bucket. Bila RPC lalu gagal, file tertinggal: kebijakan Storage tidak
// mengizinkan penghapusan (lihat ARSITEKTUR). Untuk mengurangi kasus itu, status nota dicek
// dulu dan bukti tidak diunggah bila nota jelas tidak bisa ditandai bayar.
export async function tandaiSudahBayar(_sebelumnya: StatusBayar, formData: FormData): Promise<StatusBayar> {
  await wajibPeran("toko");
  const notaId = formData.get("notaId");
  if (!adalahUuid(notaId)) return { pesan: "Nota tidak ditemukan." };
  const metode = formData.get("metode");
  if (!adalahMetode(metode)) return { pesan: "Pilih cara bayar: tunai atau transfer." };
  const catatanMentah = formData.get("catatan");
  const catatan = typeof catatanMentah === "string" ? catatanMentah.trim() : "";
  if (catatan.length > 500) return { pesan: "Catatan paling panjang 500 huruf." };

  const foto = metode === "transfer" ? await periksaFoto(formData.get("bukti")) : ({ status: "kosong" } as const);
  if (foto.status === "galat") return { galatBukti: foto.galat };

  const supabase = await buatKlienServer();
  let buktiPath: string | undefined;
  if (foto.status === "ok") {
    const { data: n } = await supabase.from("nota").select("status").eq("id", notaId).maybeSingle();
    if (!n) return { pesan: "Nota tidak ditemukan." };
    if (n.status === "belum_dibayar" || n.status === "bermasalah") {
      const jalur = await unggahBukti(supabase, notaId, foto);
      if (!jalur) return { galatBukti: "Bukti gagal diunggah. Periksa koneksi internet, lalu coba lagi." };
      buktiPath = jalur;
    }
    // Status lain: RPC menolak dengan pesan yang sesuai, tanpa ada file yang tertinggal.
  }

  // Alur v2: satu tanda bayar berlaku untuk seluruh tagihan (semua kunjungan dengan jatuh tempo sama).
  const { error } = await supabase.rpc("bayar_tagihan", {
    p_nota_id: notaId,
    p_metode: metode,
    p_bukti_path: buktiPath,
    p_catatan: catatan === "" ? undefined : catatan,
  });
  if (error) return { pesan: pesanDariDatabase(error) };

  // Nota toko dan UMKM, /toko/setoran, /toko, dan /umkm/nota.
  segarkanToko(notaId);
  revalidatePath("/toko/tagihan");
  redirect(`/toko/tagihan/${notaId}?dibayar=1`);
}

// ---------------------------------------------------------------------------
// UMKM: buat tautan nota WA
// ---------------------------------------------------------------------------

// Dipanggil langsung dari tombol Bagikan/Salin (bukan form). Token mentah hanya dikembalikan
// di respons ini; tidak ditulis ke log, URL halaman UMKM, atau revalidatePath.
export async function buatTautanNota(notaId: string): Promise<{ token?: string; pesan?: string }> {
  await wajibPeran("umkm");
  if (!adalahUuid(notaId)) return { pesan: "Nota tidak ditemukan." };
  const supabase = await buatKlienServer();
  const { data, error } = await supabase.rpc("buat_tautan_nota", { p_nota_id: notaId });
  if (error || !data) return { pesan: error ? pesanDariDatabase(error) : PESAN_GAGAL };
  return { token: data };
}
