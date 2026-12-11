"use server";

// Server Action titipan (surat titip dan hitung sisa). Memeriksa sesi dan peran sendiri, lalu hanya memvalidasi BENTUK
// isian (uuid, bilangan bulat, tanggal). Aturan bisnis (kemitraan aktif, produk di kontrak,
// produk nonaktif, kedaluwarsa, batas 30 produk, catatan) dijaga public.buat_surat_titip.

import { redirect } from "next/navigation";
import { adalahUuid } from "@/lib/kemitraan/skema";
import { koordinatDariTeks } from "@/lib/format/angka";
import type { Database } from "@/lib/supabase/database.types";
import { wajibPeran } from "@/server/auth/sesi";
import { buatKlienServer } from "@/server/supabase/server";
import { totalDiRakPerProduk } from "@/server/titipan/queries";

export type StatusSuratTitip = { pesan?: string };

type ArgsSuratTitip = Database["public"]["Functions"]["buat_surat_titip"]["Args"];

const PESAN_GAGAL = "Gagal menyimpan. Periksa koneksi internet, lalu coba lagi.";
const POLA_TANGGAL = /^(\d{4})-(\d{2})-(\d{2})$/;

// Pesan dari database untuk pelanggaran aturan sudah ditulis untuk pengguna.
function pesanDariDatabase(error: { code?: string; message: string }): string {
  if (error.code === "P0001" || error.code === "22023" || error.code === "23505") return error.message;
  if (error.code === "42501") return "Kamu tidak punya akses untuk melakukan ini.";
  return PESAN_GAGAL;
}

function adalahTanggal(nilai: unknown): nilai is string {
  if (typeof nilai !== "string") return false;
  const cocok = POLA_TANGGAL.exec(nilai);
  if (!cocok) return false;
  const [tahun, bulan, hari] = [Number(cocok[1]), Number(cocok[2]), Number(cocok[3])];
  const d = new Date(Date.UTC(tahun, bulan - 1, hari));
  return d.getUTCFullYear() === tahun && d.getUTCMonth() === bulan - 1 && d.getUTCDate() === hari;
}

function bilanganBulat(nilai: unknown): number | undefined {
  if (typeof nilai !== "string" || !/^\d{1,9}$/.test(nilai.trim())) return undefined;
  return Number(nilai.trim());
}

// Lokasi dikirim hanya bila ketiganya terbaca. GPS gagal atau ditolak tidak menghalangi.
function bacaLokasi(formData: FormData) {
  const lat = koordinatDariTeks(formData.get("lat"));
  const lng = koordinatDariTeks(formData.get("lng"));
  const akurasi = koordinatDariTeks(formData.get("akurasi"));
  if (lat === undefined || lng === undefined || akurasi === undefined) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180 || akurasi < 0) return null;
  return { lat, lng, akurasi };
}

// Tipe hasil `supabase gen types` menandai parameter fungsi tanpa nilai bawaan sebagai wajib
// dan tidak boleh null, padahal buat_surat_titip menerima null untuk lokasi dan catatan.
function kosong<T>(): T {
  return null as unknown as T;
}

export async function buatSuratTitip(_sebelumnya: StatusSuratTitip, formData: FormData): Promise<StatusSuratTitip> {
  await wajibPeran("umkm");

  const kemitraanId = formData.get("kemitraanId");
  if (!adalahUuid(kemitraanId)) return { pesan: "Pilih toko tujuan." };
  const idPermintaan = formData.get("idPermintaan");
  if (!adalahUuid(idPermintaan)) return { pesan: "Permintaan tidak memiliki kode unik. Muat ulang halaman." };

  const produk = formData.getAll("produk");
  const jumlah = formData.getAll("jumlah");
  const kedaluwarsa = formData.getAll("kedaluwarsa");
  if (produk.length === 0) return { pesan: "Isi minimal satu barang yang diantar." };
  if (produk.length > 30) return { pesan: "Satu surat titip paling banyak berisi 30 produk." };
  if (jumlah.length !== produk.length || kedaluwarsa.length !== produk.length) {
    return { pesan: "Isi produk, jumlah, dan tanggal kedaluwarsa setiap barang." };
  }

  const item: Array<{ produk_id: string; jumlah: number; kedaluwarsa: string }> = [];
  for (let i = 0; i < produk.length; i++) {
    const produkId = produk[i];
    const banyak = bilanganBulat(jumlah[i]);
    const tanggal = kedaluwarsa[i];
    if (!adalahUuid(produkId) || !adalahTanggal(tanggal)) {
      return { pesan: "Isi produk, jumlah, dan tanggal kedaluwarsa setiap barang." };
    }
    if (banyak === undefined || banyak < 1 || banyak > 100000) {
      return { pesan: "Jumlah setiap barang harus bilangan bulat antara 1 dan 100.000." };
    }
    item.push({ produk_id: produkId, jumlah: banyak, kedaluwarsa: tanggal });
  }

  const catatanMentah = formData.get("catatan");
  const catatan = typeof catatanMentah === "string" && catatanMentah.trim() !== "" ? catatanMentah.trim() : null;
  const lokasi = bacaLokasi(formData);

  const args: ArgsSuratTitip = {
    p_kemitraan_id: kemitraanId,
    p_item: item,
    p_lat: lokasi?.lat ?? kosong<number>(),
    p_lng: lokasi?.lng ?? kosong<number>(),
    p_akurasi: lokasi?.akurasi ?? kosong<number>(),
    p_catatan: catatan ?? kosong<string>(),
    p_id_permintaan: idPermintaan,
  };

  const supabase = await buatKlienServer();
  const { data, error } = await supabase.rpc("buat_surat_titip", args);
  if (error || !data) return { pesan: error ? pesanDariDatabase(error) : PESAN_GAGAL };

  redirect(`/umkm/titipan?tersimpan=${data}`);
}

export type StatusHitungSisa = { pesan?: string };

type ArgsHitungSisa = Database["public"]["Functions"]["hitung_sisa"]["Args"];

// Hitung sisa: satu baris isian per produk di rak. Bentuk isian diperiksa di sini; kelengkapan
// produk, batas barang di rak, larangan nota terbuka, dan pembagian ke pengantaran dijaga
// public.hitung_sisa.
export async function kirimHitungSisa(_sebelumnya: StatusHitungSisa, formData: FormData): Promise<StatusHitungSisa> {
  await wajibPeran("umkm");

  const kemitraanId = formData.get("kemitraanId");
  if (!adalahUuid(kemitraanId)) return { pesan: "Kemitraan tidak ditemukan." };
  const idPermintaan = formData.get("idPermintaan");
  if (!adalahUuid(idPermintaan)) return { pesan: "Permintaan tidak memiliki kode unik. Muat ulang halaman." };

  const produk = formData.getAll("produk");
  const sisaAkhir = formData.getAll("sisa_akhir");
  const retur = formData.getAll("retur");
  const ditarik = formData.getAll("ditarik");
  const dititip = formData.getAll("dititip");
  if (produk.length === 0) return { pesan: "Isi hitungan setiap produk yang ada di rak." };
  if (
    sisaAkhir.length !== produk.length ||
    retur.length !== produk.length ||
    ditarik.length !== produk.length ||
    dititip.length !== produk.length
  ) {
    return { pesan: "Isi sisa akhir, retur, dan ditarik untuk setiap produk." };
  }

  const input: Array<{ produk_id: string; sisa_akhir: number; retur: number; ditarik: number }> = [];
  // Total di rak per produk saat form dibuka, untuk dibandingkan dengan isi rak sekarang.
  const dititipForm = new Map<string, number>();
  const terlihat = new Set<string>();
  for (let i = 0; i < produk.length; i++) {
    const produkId = produk[i];
    if (!adalahUuid(produkId)) return { pesan: "Isi hitungan setiap produk yang ada di rak." };
    if (terlihat.has(produkId)) return { pesan: "Ada produk yang tercantum lebih dari sekali." };
    terlihat.add(produkId);
    const s = bilanganBulat(sisaAkhir[i]);
    const r = bilanganBulat(retur[i]);
    const d = bilanganBulat(ditarik[i]);
    const t = bilanganBulat(dititip[i]);
    if (s === undefined || r === undefined || d === undefined || t === undefined) {
      return { pesan: "Sisa akhir, retur, dan ditarik harus bilangan bulat 0 atau lebih." };
    }
    dititipForm.set(produkId, t);
    input.push({ produk_id: produkId, sisa_akhir: s, retur: r, ditarik: d });
  }

  const catatanMentah = formData.get("catatan");
  const catatan = typeof catatanMentah === "string" && catatanMentah.trim() !== "" ? catatanMentah.trim() : null;
  const lokasi = bacaLokasi(formData);

  const args: ArgsHitungSisa = {
    p_kemitraan_id: kemitraanId,
    p_input: input,
    p_lat: lokasi?.lat ?? kosong<number>(),
    p_lng: lokasi?.lng ?? kosong<number>(),
    p_akurasi: lokasi?.akurasi ?? kosong<number>(),
    p_catatan: catatan ?? kosong<string>(),
    p_id_permintaan: idPermintaan,
  };

  // Cegah hitungan dari halaman basi: bila rak berubah setelah form dibuka (misalnya surat titip
  // baru dari tab lain), isian lama masih lolos batas database dan barang baru ikut terhitung
  // laku. Masih ada celah sangat kecil antara pengecekan ini dan RPC (docs/ARSITEKTUR.md).
  const diRak = await totalDiRakPerProduk(kemitraanId);
  const rakBerubah =
    diRak.size !== dititipForm.size || [...dititipForm].some(([id, jumlah]) => diRak.get(id) !== jumlah);
  if (rakBerubah) return { pesan: "Isi rak berubah sejak halaman ini dibuka. Muat ulang halaman, lalu hitung lagi." };

  const supabase = await buatKlienServer();
  const { data: notaId, error } = await supabase.rpc("hitung_sisa", args);
  if (error || !notaId) return { pesan: error ? pesanDariDatabase(error) : PESAN_GAGAL };

  const { data: nota } = await supabase.from("nota").select("nomor").eq("id", notaId).maybeSingle();
  redirect(nota ? `/umkm/titipan?nota=${encodeURIComponent(nota.nomor)}` : "/umkm/titipan");
}
