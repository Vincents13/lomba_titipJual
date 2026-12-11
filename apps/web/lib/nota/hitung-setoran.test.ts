import { describe, expect, it } from "vitest";
// Diimpor lewat alias "@" untuk memastikan konfigurasi Vitest sama dengan tsconfig.
import { bagiKePengantaran, hitungUntung, ringkasNota, type BarisNota } from "@/lib/nota";

const baris = (isi: Partial<BarisNota>): BarisNota => ({
  itemId: "x", sisaAwal: 0, retur: 0, ditarik: 0, laku: 0, sisaAkhir: 0,
  hargaJual: 12000, hargaSetor: 9600, subtotal: 0, ...isi,
});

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
      [{ id: "antar", diantarPada: "2026-12-01T08:00:00+07:00", sisaAwal: 30, hargaJual: 12000, hargaSetor: 9600 }],
      { sisaAkhir: 8, retur: 2, ditarik: 0 },
    );
    expect(hitungUntung(hasil, 6500)).toEqual({ untungTerjual: 62000, rugiModalRetur: 13000 });
  });

  it("barang ditarik tidak menjadi rugi modal", () => {
    expect(hitungUntung([baris({ ditarik: 5, laku: 25 })], 6500)).toEqual({
      untungTerjual: 25 * 3100,
      rugiModalRetur: 0,
    });
  });

  it("menolak modal negatif atau pecahan", () => {
    expect(() => hitungUntung([], -1)).toThrow("Modal harus bilangan bulat 0 atau lebih.");
    expect(() => hitungUntung([], 10.5)).toThrow("Modal harus bilangan bulat 0 atau lebih.");
  });
});
