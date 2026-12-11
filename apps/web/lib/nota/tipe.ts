// Tipe bersama rumus nota. Bebas rahasia dan dependensi server, aman diimpor browser.
// Nilai enum diambil dari tipe database agar selalu sama dengan skema.
import type { Enums } from "@/lib/supabase/database.types";

// Tanggal kalender zona Asia/Jakarta dalam format "YYYY-MM-DD".
export type TanggalWib = string;

export type StatusNota = Enums<"status_nota">;
// "terlambat" tidak disimpan; diturunkan saat ditampilkan (lihat statusTampil).
export type StatusTampilNota = StatusNota | "terlambat";
export type JenisJatuhTempo = Enums<"jenis_jatuh_tempo">;
export type StatusLokasi = Enums<"status_lokasi">;

// Satu item pengantaran (surat_titip_item) untuk satu produk yang masih ada di rak.
export interface ItemPengantaran {
  id: string;
  produkId: string;
  // Waktu antar (ISO 8601), dipakai untuk mengurutkan dari yang tertua.
  diantarPada: string;
  // Sisa item ini di awal periode hitung (sisa terkonfirmasi terakhir).
  sisaAwal: number;
  hargaJual: number;
  hargaSetor: number;
}

// Isian hitung sisa untuk satu produk: total dari semua pengantaran produk itu.
export interface InputProduk {
  sisaAkhir: number;
  retur: number;
  ditarik: number;
}

// Hasil pembagian ke satu item pengantaran. Sama dengan kolom nota_baris.
export interface BarisNota {
  itemId: string;
  produkId: string;
  sisaAwal: number;
  retur: number;
  ditarik: number;
  laku: number;
  sisaAkhir: number;
  hargaJual: number;
  hargaSetor: number;
  // laku × hargaSetor
  subtotal: number;
}

// Galat isian yang pesannya boleh ditampilkan langsung ke pengguna.
export class GalatNota extends Error {
  constructor(pesan: string) {
    super(pesan);
    this.name = "GalatNota";
  }
}
