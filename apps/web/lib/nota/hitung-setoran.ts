// Ringkasan uang dari baris nota. Rupiah selalu bilangan bulat.
import { wajibBulatNonNegatif } from "./bagi-pengantaran";
import type { BarisNota } from "./tipe";

export interface RingkasanNota {
  terjual: number;
  // Jumlah laku × harga setor terkunci tiap baris.
  totalTagihan: number;
}

export function ringkasNota(baris: readonly BarisNota[]): RingkasanNota {
  let terjual = 0;
  let totalTagihan = 0;
  for (const b of baris) {
    terjual += b.laku;
    totalTagihan += b.laku * b.hargaSetor;
  }
  return { terjual, totalTagihan };
}

export interface UntungNota {
  // Σ laku × (harga setor − modal): margin UMKM dari barang yang terjual.
  untungTerjual: number;
  // Σ retur × modal: modal yang hilang karena barang rusak/kedaluwarsa. Ditarik tidak rugi.
  rugiModalRetur: number;
}

// Baris harus berasal dari satu produk; modalPerProduk adalah modal per satuan produk itu.
// Untuk nota berisi beberapa produk, panggil per produk lalu jumlahkan.
export function hitungUntung(baris: readonly BarisNota[], modalPerProduk: number): UntungNota {
  wajibBulatNonNegatif(modalPerProduk, "Modal");
  let untungTerjual = 0;
  let rugiModalRetur = 0;
  for (const b of baris) {
    untungTerjual += b.laku * (b.hargaSetor - modalPerProduk);
    rugiModalRetur += b.retur * modalPerProduk;
  }
  return { untungTerjual, rugiModalRetur };
}
