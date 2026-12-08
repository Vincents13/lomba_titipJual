import { z } from "zod";
import { angkaDariTeks, koordinatDariTeks } from "@/lib/format/angka";
import {
  JADWAL_SETOR,
  JENIS_TOKO,
  KAPASITAS_RAK,
  KATEGORI_PRODUK,
  LAMA_USAHA,
  RENTANG_OMZET,
} from "./pilihan";

// Skema form profil awal. Database memeriksa ulang aturan yang sama (check constraint dan
// fungsi simpan_profil_*), jadi skema ini untuk pesan yang ramah, bukan satu-satunya penjaga.

function teks(min: number, max: number, nama: string) {
  return z
    .string({ error: `${nama} wajib diisi.` })
    .trim()
    .min(min, { error: min <= 1 ? `${nama} wajib diisi.` : `${nama} minimal ${min} huruf.` })
    .max(max, { error: `${nama} maksimal ${max} huruf.` });
}

function teksOpsional(max: number, nama: string) {
  return z
    .string()
    .trim()
    .max(max, { error: `${nama} maksimal ${max} huruf.` })
    .optional()
    .transform((v) => (v ? v : undefined));
}

function pilihan<T extends readonly [string, ...string[]]>(nilai: T, pesan: string) {
  return z.enum(nilai, { error: pesan });
}

function rupiahWajib(nama: string, maks = 10_000_000) {
  return z.preprocess(
    angkaDariTeks,
    z
      .number({ error: `${nama} wajib diisi.` })
      .int()
      .min(1, { error: `${nama} harus lebih dari Rp0.` })
      .max(maks, { error: `${nama} terlalu besar.` }),
  );
}

const lintang = z.preprocess(koordinatDariTeks, z.number().min(-90).max(90).optional());
const bujur = z.preprocess(koordinatDariTeks, z.number().min(-180).max(180).optional());

export const skemaProfilUmkm = z.object({
  namaUsaha: teks(2, 80, "Nama usaha"),
  lamaUsaha: pilihan(LAMA_USAHA, "Pilih lama usaha."),
  rentangOmzet: pilihan(RENTANG_OMZET, "Pilih rentang omzet."),
  kelurahan: teks(2, 80, "Kelurahan"),
  kota: teks(2, 80, "Kota"),
  lat: lintang,
  lng: bujur,
});

export const skemaProduk = z
  .object({
    nama: teks(2, 80, "Nama produk"),
    kategori: pilihan(KATEGORI_PRODUK, "Pilih kategori produk."),
    hargaJual: rupiahWajib("Harga jual"),
    hargaSetor: rupiahWajib("Harga setor"),
    modal: z.preprocess(
      angkaDariTeks,
      z.number().int().min(0).max(10_000_000, { error: "Modal terlalu besar." }).optional(),
    ),
    masaSimpan: z.preprocess(
      angkaDariTeks,
      z
        .number({ error: "Masa simpan wajib diisi." })
        .int()
        .min(1, { error: "Masa simpan minimal 1 hari." })
        .max(3650, { error: "Masa simpan maksimal 3650 hari." }),
    ),
    noPirt: teksOpsional(40, "Nomor PIRT"),
    halal: teksOpsional(60, "Nomor sertifikat halal"),
  })
  .refine((d) => d.hargaSetor <= d.hargaJual, {
    error: "Harga setor tidak boleh lebih besar dari harga jual.",
    path: ["hargaSetor"],
  });

export const skemaProfilToko = z.object({
  nama: teks(2, 80, "Nama toko"),
  jenis: pilihan(JENIS_TOKO, "Pilih jenis toko."),
  alamat: teks(5, 300, "Alamat"),
  kelurahan: teksOpsional(80, "Kelurahan"),
  kota: teks(2, 80, "Kota"),
  kategori: z
    .array(pilihan(KATEGORI_PRODUK, "Kategori tidak dikenal."))
    .min(1, { error: "Pilih minimal satu kategori." }),
  komisi: z.preprocess(
    angkaDariTeks,
    z.number().int().min(0).max(90, { error: "Komisi maksimal 90%." }).optional(),
  ),
  jadwalSetor: pilihan(JADWAL_SETOR, "Pilih jadwal setor.").optional(),
  kapasitasRak: pilihan(KAPASITAS_RAK, "Pilih kapasitas rak.").optional(),
  // Boleh kosong saat mengubah profil yang pinnya sudah tersimpan; database menolak
  // profil baru tanpa pin (galat 22023) dan Server Action menampilkannya di kolom lokasi.
  lat: lintang,
  lng: bujur,
});

export type KolomProfilUmkm = keyof z.input<typeof skemaProfilUmkm>;
export type KolomProduk = keyof z.input<typeof skemaProduk> | "foto";
export type KolomProfilToko = keyof z.input<typeof skemaProfilToko> | "foto";
