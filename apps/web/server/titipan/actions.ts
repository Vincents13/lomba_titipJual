"use server";

// Server Action surat titip. Memeriksa sesi dan peran sendiri, lalu hanya memvalidasi BENTUK
// isian (uuid, bilangan bulat, tanggal). Aturan bisnis (kemitraan aktif, produk di kontrak,
// produk nonaktif, kedaluwarsa, batas 30 produk, catatan) dijaga public.buat_surat_titip.

import { redirect } from "next/navigation";
import { adalahUuid } from "@/lib/kemitraan/skema";
import { koordinatDariTeks } from "@/lib/format/angka";
import type { Database } from "@/lib/supabase/database.types";
import { wajibPeran } from "@/server/auth/sesi";
import { buatKlienServer } from "@/server/supabase/server";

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
