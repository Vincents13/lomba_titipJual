// Ringkasan uang dari baris nota. Rupiah selalu bilangan bulat.
import { GalatNota, type BarisNota } from "./tipe";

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

// Peta produkId → modal per satuan produk itu (produk_biaya).
export type ModalPerProduk = Readonly<Record<string, number>>;

// Baris boleh berasal dari beberapa produk; modal tiap baris diambil menurut produkId-nya.
export function hitungUntung(baris: readonly BarisNota[], modalPerProduk: ModalPerProduk): UntungNota {
  let untungTerjual = 0;
  let rugiModalRetur = 0;
  for (const b of baris) {
    const modal = Object.hasOwn(modalPerProduk, b.produkId) ? modalPerProduk[b.produkId] : undefined;
    if (modal === undefined) {
      throw new GalatNota(`Modal untuk produk ${b.produkId} belum ada.`);
    }
    if (!Number.isInteger(modal) || modal < 0) {
      throw new GalatNota(`Modal untuk produk ${b.produkId} harus bilangan bulat 0 atau lebih.`);
    }
    untungTerjual += b.laku * (b.hargaSetor - modal);
    rugiModalRetur += b.retur * modal;
  }
  return { untungTerjual, rugiModalRetur };
}
