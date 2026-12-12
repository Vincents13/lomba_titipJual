import { describe, expect, it } from "vitest";
import { bagiKePengantaran, urutkanTertua } from "./bagi-pengantaran";
import { ringkasNota } from "./hitung-setoran";
import { GalatNota, type BarisNota, type ItemPengantaran } from "./tipe";

// Pengantaran contoh PRD (waktu WIB ditulis sebagai ISO dengan offset +07:00).
const antar1Des: ItemPengantaran = {
  id: "antar-1des", produkId: "keripik", diantarPada: "2026-12-01T08:00:00+07:00", sisaAwal: 30, hargaJual: 12000, hargaSetor: 9600,
};
const antar8Des: ItemPengantaran = {
  id: "antar-8des", produkId: "keripik", diantarPada: "2026-12-08T08:00:00+07:00", sisaAwal: 20, hargaJual: 12500, hargaSetor: 10000,
};

function seimbang(baris: BarisNota[]) {
  for (const b of baris) {
    expect(b.retur + b.ditarik + b.laku + b.sisaAkhir).toBe(b.sisaAwal);
    expect(b.subtotal).toBe(b.laku * b.hargaSetor);
  }
}

describe("bagiKePengantaran: contoh PRD", () => {
  it("a) 30 bungkus, sisa 8, retur 2 → terjual 20, Rp192.000", () => {
    const baris = bagiKePengantaran([antar1Des], { sisaAkhir: 8, retur: 2, ditarik: 0 });
    expect(baris).toEqual([
      { itemId: "antar-1des", produkId: "keripik", sisaAwal: 30, retur: 2, ditarik: 0, laku: 20, sisaAkhir: 8, hargaJual: 12000, hargaSetor: 9600, subtotal: 192000 },
    ]);
    expect(ringkasNota(baris)).toEqual({ terjual: 20, totalTagihan: 192000 });
  });

  it("b) kunjungan kedua: sisa 8 + isi ulang 10, sisa akhir 5 → sisa dari item baru, terjual 13, Rp124.800", () => {
    const lama = { ...antar1Des, sisaAwal: 8 };
    const baru: ItemPengantaran = { id: "isi-ulang", produkId: "keripik", diantarPada: "2026-12-04T09:00:00+07:00", sisaAwal: 10, hargaJual: 12000, hargaSetor: 9600 };
    const baris = bagiKePengantaran([baru, lama], { sisaAkhir: 5, retur: 0, ditarik: 0 });
    seimbang(baris);
    expect(baris.map((b) => [b.itemId, b.laku, b.sisaAkhir])).toEqual([
      ["antar-1des", 8, 0],
      ["isi-ulang", 5, 5],
    ]);
    expect(ringkasNota(baris)).toEqual({ terjual: 13, totalTagihan: 124800 });
  });

  it("c) perubahan harga: sisa 12, retur 3 → Rp339.200", () => {
    const baris = bagiKePengantaran([antar1Des, antar8Des], { sisaAkhir: 12, retur: 3, ditarik: 0 });
    seimbang(baris);
    const [b1, b8] = baris;
    expect(b1).toMatchObject({ itemId: "antar-1des", retur: 3, ditarik: 0, laku: 27, sisaAkhir: 0, subtotal: 259200 });
    expect(b8).toMatchObject({ itemId: "antar-8des", retur: 0, ditarik: 0, laku: 8, sisaAkhir: 12, subtotal: 80000 });
    expect(ringkasNota(baris)).toEqual({ terjual: 35, totalTagihan: 339200 });
  });

  it("d) ditarik: sisa 10, ditarik 5 → Rp340.000", () => {
    const baris = bagiKePengantaran([antar8Des, antar1Des], { sisaAkhir: 10, retur: 0, ditarik: 5 });
    seimbang(baris);
    const [b1, b8] = baris;
    expect(b1).toMatchObject({ itemId: "antar-1des", retur: 0, ditarik: 5, laku: 25, sisaAkhir: 0, subtotal: 240000 });
    expect(b8).toMatchObject({ itemId: "antar-8des", retur: 0, ditarik: 0, laku: 10, sisaAkhir: 10, subtotal: 100000 });
    expect(ringkasNota(baris)).toEqual({ terjual: 35, totalTagihan: 340000 });
  });
});

describe("bagiKePengantaran: urutan pembagian", () => {
  it("sisa akhir melebihi item terbaru diambil juga dari item yang lebih lama", () => {
    const baris = bagiKePengantaran([antar1Des, antar8Des], { sisaAkhir: 25, retur: 0, ditarik: 0 });
    seimbang(baris);
    expect(baris.map((b) => b.sisaAkhir)).toEqual([5, 20]);
    expect(ringkasNota(baris).terjual).toBe(25);
  });

  it("retur dihabiskan dulu dari item tertua, baru ditarik, lalu laku", () => {
    const baris = bagiKePengantaran([antar1Des, antar8Des], { sisaAkhir: 10, retur: 28, ditarik: 5 });
    seimbang(baris);
    expect(baris.map((b) => [b.retur, b.ditarik, b.laku, b.sisaAkhir])).toEqual([
      [28, 2, 0, 0],
      [0, 3, 7, 10],
    ]);
  });

  it("semua barang masih di rak → tidak ada yang laku", () => {
    const baris = bagiKePengantaran([antar1Des, antar8Des], { sisaAkhir: 50, retur: 0, ditarik: 0 });
    expect(ringkasNota(baris)).toEqual({ terjual: 0, totalTagihan: 0 });
  });

  it("item dengan sisa awal 0 dilewati", () => {
    const habis = { ...antar1Des, id: "habis", diantarPada: "2026-11-20T08:00:00+07:00", sisaAwal: 0 };
    const baris = bagiKePengantaran([habis, antar8Des], { sisaAkhir: 0, retur: 0, ditarik: 0 });
    expect(baris.map((b) => b.itemId)).toEqual(["antar-8des"]);
  });

  it("waktu antar sama diurutkan menurut id agar hasilnya tetap", () => {
    const a = { ...antar1Des, id: "b" };
    const b = { ...antar1Des, id: "a" };
    expect(urutkanTertua([a, b]).map((i) => i.id)).toEqual(["a", "b"]);
  });
});

describe("bagiKePengantaran: kasus batas", () => {
  it("menolak isian yang melebihi barang di rak", () => {
    expect(() => bagiKePengantaran([antar1Des, antar8Des], { sisaAkhir: 40, retur: 8, ditarik: 3 })).toThrow(
      "Jumlah sisa akhir, retur, dan ditarik (51) melebihi barang di rak (50).",
    );
  });

  it("menerima isian yang tepat sama dengan barang di rak", () => {
    const baris = bagiKePengantaran([antar1Des, antar8Des], { sisaAkhir: 40, retur: 7, ditarik: 3 });
    expect(ringkasNota(baris).terjual).toBe(0);
  });

  it.each([
    [{ sisaAkhir: -1, retur: 0, ditarik: 0 }, "Sisa akhir harus bilangan bulat 0 atau lebih."],
    [{ sisaAkhir: 0, retur: 1.5, ditarik: 0 }, "Retur harus bilangan bulat 0 atau lebih."],
    [{ sisaAkhir: 0, retur: 0, ditarik: Number.NaN }, "Ditarik harus bilangan bulat 0 atau lebih."],
  ])("menolak angka negatif, pecahan, atau bukan angka: %o", (input, pesan) => {
    expect(() => bagiKePengantaran([antar1Des], input)).toThrow(pesan);
  });

  it("menolak sisa awal atau harga yang tidak valid", () => {
    expect(() => bagiKePengantaran([{ ...antar1Des, sisaAwal: 2.5 }], { sisaAkhir: 0, retur: 0, ditarik: 0 })).toThrow(GalatNota);
    expect(() => bagiKePengantaran([{ ...antar1Des, hargaSetor: 0 }], { sisaAkhir: 0, retur: 0, ditarik: 0 })).toThrow(
      "Harga setor harus bilangan bulat lebih dari 0.",
    );
    expect(() => bagiKePengantaran([{ ...antar1Des, hargaSetor: 13000 }], { sisaAkhir: 0, retur: 0, ditarik: 0 })).toThrow(
      "Harga setor tidak boleh melebihi harga jual.",
    );
  });

  it("menolak hitungan tanpa pengantaran", () => {
    expect(() => bagiKePengantaran([], { sisaAkhir: 0, retur: 0, ditarik: 0 })).toThrow(
      "Tidak ada barang di rak untuk produk ini, jadi belum ada yang bisa dihitung.",
    );
  });

  it("menolak waktu antar yang tidak valid", () => {
    expect(() =>
      bagiKePengantaran([antar1Des, { ...antar8Des, diantarPada: "kemarin" }], { sisaAkhir: 0, retur: 0, ditarik: 0 }),
    ).toThrow("Waktu antar pengantaran tidak valid.");
  });

  it("menolak pengantaran dari produk yang berbeda", () => {
    expect(() =>
      bagiKePengantaran([antar1Des, { ...antar8Des, produkId: "rempeyek" }], { sisaAkhir: 0, retur: 0, ditarik: 0 }),
    ).toThrow("Semua pengantaran yang dibagi harus untuk produk yang sama.");
  });

  it("meneruskan produkId ke setiap baris", () => {
    const baris = bagiKePengantaran([antar1Des, antar8Des], { sisaAkhir: 12, retur: 3, ditarik: 0 });
    expect(baris.map((b) => b.produkId)).toEqual(["keripik", "keripik"]);
  });
});
