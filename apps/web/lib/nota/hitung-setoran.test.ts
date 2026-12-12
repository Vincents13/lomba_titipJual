import { describe, expect, it } from "vitest";
// Diimpor lewat alias "@" untuk memastikan konfigurasi Vitest sama dengan tsconfig.
import { bagiKePengantaran, hitungUntung, ringkasNota, type BarisNota } from "@/lib/nota";

const baris = (isi: Partial<BarisNota>): BarisNota => ({
  itemId: "x", produkId: "keripik", sisaAwal: 0, retur: 0, ditarik: 0, laku: 0, sisaAkhir: 0,
  hargaJual: 12000, hargaSetor: 9600, subtotal: 0, ...isi,
});

// Modal per satuan dari data demo: Keripik Tempe Rp6.500, Rempeyek Kacang Rp5.200.
const modal = { keripik: 6500, rempeyek: 5200 };

describe("ringkasNota", () => {
  it("menjumlahkan laku dan laku × harga setor per baris", () => {
    expect(
      ringkasNota([
        baris({ laku: 27, hargaSetor: 9600 }),
        baris({ laku: 8, hargaSetor: 10000 }),
      ]),
    ).toEqual({ terjual: 35, totalTagihan: 339200 });
  });

  it("nota kosong bernilai 0", () => {
    expect(ringkasNota([])).toEqual({ terjual: 0, totalTagihan: 0 });
  });
});

describe("hitungUntung", () => {
  it("contoh PRD a): untung Rp62.000 dan rugi modal retur Rp13.000 (modal Rp6.500)", () => {
    const hasil = bagiKePengantaran(
      [{ id: "antar", produkId: "keripik", diantarPada: "2026-12-01T08:00:00+07:00", sisaAwal: 30, hargaJual: 12000, hargaSetor: 9600 }],
      { sisaAkhir: 8, retur: 2, ditarik: 0 },
    );
    expect(hitungUntung(hasil, modal)).toEqual({ untungTerjual: 62000, rugiModalRetur: 13000 });
  });

  it("nota dua produk dihitung sekaligus dengan modal masing-masing", () => {
    const keripik = bagiKePengantaran(
      [{ id: "k", produkId: "keripik", diantarPada: "2026-12-01T08:00:00+07:00", sisaAwal: 30, hargaJual: 12000, hargaSetor: 9600 }],
      { sisaAkhir: 8, retur: 2, ditarik: 0 },
    );
    const rempeyek = bagiKePengantaran(
      [{ id: "r", produkId: "rempeyek", diantarPada: "2026-12-01T08:00:00+07:00", sisaAwal: 20, hargaJual: 10000, hargaSetor: 8000 }],
      { sisaAkhir: 4, retur: 1, ditarik: 0 },
    );
    const semua = [...keripik, ...rempeyek];
    // Keripik: laku 20 × (9.600 − 6.500) = 62.000; retur 2 × 6.500 = 13.000.
    // Rempeyek: laku 15 × (8.000 − 5.200) = 42.000; retur 1 × 5.200 = 5.200.
    expect(hitungUntung(semua, modal)).toEqual({ untungTerjual: 104000, rugiModalRetur: 18200 });
    expect(ringkasNota(semua)).toEqual({ terjual: 35, totalTagihan: 192000 + 120000 });
  });

  it("barang ditarik tidak menjadi rugi modal", () => {
    expect(hitungUntung([baris({ ditarik: 5, laku: 25 })], modal)).toEqual({
      untungTerjual: 25 * 3100,
      rugiModalRetur: 0,
    });
  });

  it("menolak modal produk yang tidak ada", () => {
    expect(() => hitungUntung([baris({ produkId: "kue-lapis", laku: 1 })], modal)).toThrow(
      "Modal untuk produk kue-lapis belum ada.",
    );
    // Nama bawaan objek (misalnya "toString") tidak dianggap sebagai modal.
    expect(() => hitungUntung([baris({ produkId: "toString" })], modal)).toThrow("belum ada");
  });

  it("menolak modal negatif atau pecahan", () => {
    expect(() => hitungUntung([baris({})], { keripik: -1 })).toThrow(
      "Modal untuk produk keripik harus bilangan bulat 0 atau lebih.",
    );
    expect(() => hitungUntung([baris({})], { keripik: 10.5 })).toThrow(
      "Modal untuk produk keripik harus bilangan bulat 0 atau lebih.",
    );
  });

  it("nota kosong tidak memerlukan modal", () => {
    expect(hitungUntung([], {})).toEqual({ untungTerjual: 0, rugiModalRetur: 0 });
  });
});
