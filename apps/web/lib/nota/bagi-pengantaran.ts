// Pembagian hitung sisa satu produk ke item-item pengantarannya (docs/ARSITEKTUR.md,
// "Pembagian hitungan ke pengantaran"):
//   1. Sisa akhir dianggap berasal dari pengantaran TERBARU.
//   2. Barang yang keluar dari rak diambil dari pengantaran TERTUA dengan urutan
//      retur, lalu ditarik, lalu laku.
// Setiap baris memenuhi retur + ditarik + laku + sisaAkhir = sisaAwal, sama dengan
// constraint nota_baris. Rumus ini untuk pratinjau form; hasil yang disimpan tetap
// dihitung database dengan aturan yang sama.
import { GalatNota, type BarisNota, type InputProduk, type ItemPengantaran } from "./tipe";

export function wajibBulatNonNegatif(nilai: number, label: string): void {
  if (!Number.isInteger(nilai) || nilai < 0) {
    throw new GalatNota(`${label} harus bilangan bulat 0 atau lebih.`);
  }
}

function wajibHarga(nilai: number, label: string): void {
  if (!Number.isInteger(nilai) || nilai <= 0) {
    throw new GalatNota(`${label} harus bilangan bulat lebih dari 0.`);
  }
}

function waktuAntar(item: ItemPengantaran): number {
  const waktu = Date.parse(item.diantarPada);
  if (Number.isNaN(waktu)) throw new GalatNota("Waktu antar pengantaran tidak valid.");
  return waktu;
}

// Dari pengantaran tertua ke terbaru. Waktu sama diurutkan menurut id agar hasilnya tetap.
export function urutkanTertua(items: readonly ItemPengantaran[]): ItemPengantaran[] {
  return [...items].sort((a, b) => {
    const selisih = waktuAntar(a) - waktuAntar(b);
    if (selisih !== 0) return selisih;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}

export function bagiKePengantaran(
  items: readonly ItemPengantaran[],
  input: InputProduk,
): BarisNota[] {
  wajibBulatNonNegatif(input.sisaAkhir, "Sisa akhir");
  wajibBulatNonNegatif(input.retur, "Retur");
  wajibBulatNonNegatif(input.ditarik, "Ditarik");

  for (const item of items) {
    if (item.produkId !== items[0].produkId) {
      throw new GalatNota("Semua pengantaran yang dibagi harus untuk produk yang sama.");
    }
    wajibBulatNonNegatif(item.sisaAwal, "Sisa awal pengantaran");
    wajibHarga(item.hargaJual, "Harga jual");
    wajibHarga(item.hargaSetor, "Harga setor");
    if (item.hargaSetor > item.hargaJual) {
      throw new GalatNota("Harga setor tidak boleh melebihi harga jual.");
    }
  }

  // Hanya item yang masih punya barang di rak yang ikut dihitung.
  const urut = urutkanTertua(items.filter((item) => item.sisaAwal > 0));
  if (urut.length === 0) {
    throw new GalatNota("Tidak ada barang di rak untuk produk ini, jadi belum ada yang bisa dihitung.");
  }

  const diRak = urut.reduce((jumlah, item) => jumlah + item.sisaAwal, 0);
  const diisi = input.sisaAkhir + input.retur + input.ditarik;
  if (diisi > diRak) {
    throw new GalatNota(
      `Jumlah sisa akhir, retur, dan ditarik (${diisi}) melebihi barang di rak (${diRak}).`,
    );
  }

  // 1. Sisa akhir dari pengantaran terbaru ke yang lebih lama.
  const sisaAkhir = urut.map(() => 0);
  let belumDibagi = input.sisaAkhir;
  for (let i = urut.length - 1; i >= 0 && belumDibagi > 0; i--) {
    const ambil = Math.min(belumDibagi, urut[i].sisaAwal);
    sisaAkhir[i] = ambil;
    belumDibagi -= ambil;
  }

  // 2. Yang keluar dari rak, dari pengantaran tertua: retur, lalu ditarik, sisanya laku.
  let returTersisa = input.retur;
  let ditarikTersisa = input.ditarik;
  return urut.map((item, i) => {
    let keluar = item.sisaAwal - sisaAkhir[i];
    const retur = Math.min(returTersisa, keluar);
    returTersisa -= retur;
    keluar -= retur;
    const ditarik = Math.min(ditarikTersisa, keluar);
    ditarikTersisa -= ditarik;
    keluar -= ditarik;
    const laku = keluar;
    return {
      itemId: item.id,
      produkId: item.produkId,
      sisaAwal: item.sisaAwal,
      retur,
      ditarik,
      laku,
      sisaAkhir: sisaAkhir[i],
      hargaJual: item.hargaJual,
      hargaSetor: item.hargaSetor,
      subtotal: laku * item.hargaSetor,
    };
  });
}
