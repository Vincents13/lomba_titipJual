import { describe, expect, it } from "vitest";
import {
  bagianTokoPersen, cocokKomisi, galatKunjungan, hargaSetorMaks, hitungKunjungan, jatuhTempoMingguan,
  masaTitipHari, pratinjauKunjungan, tanggalAmbil, teksHariBuka,
} from "./aturan";
import { laporanToko, laporanUmkm, rentangPeriode, selesaiDihitung } from "@/lib/laporan/akuntansi";
import { saranPerToko } from "@/lib/saran/produksi";

describe("komisi minimal", () => {
  it("harga jual Rp10.000 komisi 20% → setor maksimal Rp8.000", () => {
    expect(hargaSetorMaks(10000, 20)).toBe(8000);
  });
  it("dibulatkan ke bawah", () => {
    expect(hargaSetorMaks(12500, 15)).toBe(10625);
    expect(hargaSetorMaks(9999, 20)).toBe(7999);
  });
  it("bagian toko Rp12.000 setor Rp9.600 = 20%", () => {
    expect(bagianTokoPersen(12000, 9600)).toBe(20);
    expect(bagianTokoPersen(12000, 9700)).toBe(19);
  });
  it("cocokKomisi: harga produk sama untuk semua toko, komisi toko hanya syarat cocok", () => {
    expect(cocokKomisi(12000, 9600, 15)).toEqual({ cocok: true, beri: 20 });
    expect(cocokKomisi(12000, 9600, 20)).toEqual({ cocok: true, beri: 20 });
    expect(cocokKomisi(12000, 9600, 25)).toEqual({ cocok: false, beri: 20 });
    expect(cocokKomisi(12000, 9700, 20).cocok).toBe(false);
    expect(cocokKomisi(12000, 9600, null).cocok).toBe(true);
  });
});

describe("masa titip dan tanggal ambil", () => {
  it("yang lebih pendek antara lama titip dan masa simpan", () => {
    expect(masaTitipHari(7, 3)).toBe(3);
    expect(masaTitipHari(7, 30)).toBe(7);
    expect(masaTitipHari(null, 5)).toBe(5);
  });
  it("hari tutup dimajukan ke hari buka terakhir", () => {
    // 14 Des 2026 Senin; +6 = Minggu 20 Des, toko buka Sen–Sab → Sabtu 19 Des.
    expect(tanggalAmbil("2026-12-14", 6, [1, 2, 3, 4, 5, 6])).toBe("2026-12-19");
    expect(tanggalAmbil("2026-12-14", 3, [1, 2, 3, 4, 5, 6])).toBe("2026-12-17");
  });
  it("ringkasan hari buka", () => {
    expect(teksHariBuka([1, 2, 3, 4, 5, 6, 7])).toBe("Setiap hari");
    expect(teksHariBuka([1, 2, 3, 4, 5, 6])).toBe("Sen–Sab");
  });
});

describe("kunjungan: laku = diantar − kembali", () => {
  it("contoh serah terima: keripik 30−10 dan pisang 15−3 = Rp288.000", () => {
    const keripik = hitungKunjungan(30, 10, 9600);
    const pisang = hitungKunjungan(15, 3, 8000);
    expect(keripik).toEqual({ laku: 20, persen: 67, tagihan: 192000 });
    expect(pisang.laku).toBe(12);
    expect(keripik.tagihan + pisang.tagihan).toBe(288000);
  });
});

describe("kunjungan sebagian (keputusan 16 Des)", () => {
  it("Keripik 30 di rak, 12 tetap di rak, 0 dibawa pulang → laku 18, Rp172.800", () => {
    expect(pratinjauKunjungan([{ sisa: 30, hargaSetor: 9600 }], 12, 0)).toEqual({ laku: 18, tagihan: 172800 });
  });
  it("Donat 20, dibawa pulang 3 → laku 17 × Rp4.000 = Rp68.000", () => {
    expect(pratinjauKunjungan([{ sisa: 20, hargaSetor: 4000 }], 0, 3)).toEqual({ laku: 17, tagihan: 68000 });
  });
  it("tetap dari pengantaran terbaru, dibawa pulang dari tertua (harga berbeda)", () => {
    // 1 Des 30 × Rp9.600, 8 Des 20 × Rp10.000. Tetap 12 (dari 8 Des), pulang 3 (dari 1 Des).
    // Laku 27 × 9.600 + 8 × 10.000 = Rp339.200.
    const item = [{ sisa: 30, hargaSetor: 9600 }, { sisa: 20, hargaSetor: 10000 }];
    expect(pratinjauKunjungan(item, 12, 3)).toEqual({ laku: 35, tagihan: 339200 });
  });
  it("galat isian sama dengan database", () => {
    expect(galatKunjungan(30, 20, 11)).toBe("Masih di rak dan dibawa pulang paling banyak 30 jumlahnya.");
    expect(galatKunjungan(20, 5, 0, 20)).toBe("20 barang sudah habis masa titipnya, bawa pulang.");
    expect(galatKunjungan(30, -1, 0)).toBe("Jumlah masih di rak dan dibawa pulang harus bilangan bulat 0 atau lebih.");
    expect(galatKunjungan(30, 12, 0, 0)).toBeNull();
    expect(galatKunjungan(20, 0, 3, 20)).toBeNull();
  });
});

describe("jadwal mingguan", () => {
  it("dikonfirmasi Senin 14 Des, bayar tiap Jumat → 18 Des", () => {
    expect(jatuhTempoMingguan("2026-12-14", 5)).toBe("2026-12-18");
  });
  it("dikonfirmasi pada hari bayar → hari itu juga", () => {
    expect(jatuhTempoMingguan("2026-12-18", 5)).toBe("2026-12-18");
  });
});

describe("laporan", () => {
  it("UMKM: pendapatan, HPP, rugi dibuang, laba bersih", () => {
    const r = laporanUmkm(
      [
        { produkId: "k", produk: "Keripik", tokoKey: "d", toko: "Dimas", selesai: 30, laku: 20, dibuang: 2, hargaJual: 12000, hargaSetor: 9600, modal: 6500 },
        { produkId: "p", produk: "Pisang", tokoKey: "d", toko: "Dimas", selesai: 15, laku: 12, dibuang: 0, hargaJual: 10000, hargaSetor: 8000, modal: 5000 },
      ],
      50000,
    );
    expect(r.pendapatan).toBe(288000);
    expect(r.hpp).toBe(20 * 6500 + 12 * 5000);
    expect(r.rugiDibuang).toBe(13000);
    expect(r.labaBersih).toBe(288000 - 190000 - 13000 - 50000);
    expect(r.persenLaku).toBe(71);
  });
  it("toko: penjualan, wajib setor, laba titipan", () => {
    const r = laporanToko(
      [{ produkId: "k", produk: "Keripik", umkm: "Bu Sri", tokoKey: "d", toko: "Dimas", selesai: 30, laku: 20, dibuang: 0, hargaJual: 12000, hargaSetor: 9600, modal: null }],
      0,
    );
    expect(r.penjualan).toBe(240000);
    expect(r.wajibSetor).toBe(192000);
    expect(r.labaTitipan).toBe(48000);
  });
  it("persen laku hanya dari barang yang selesai dihitung (yang masih di rak tidak ikut)", () => {
    // 31 Keripik di rak, laku 19, 12 masih di rak → 19 selesai. Kunjungan berikut: 12 di rak, laku 10, 2 dibawa pulang.
    const k1 = selesaiDihitung({ laku: 19, retur: 0, ditarik: 0 });
    const k2 = selesaiDihitung({ laku: 10, retur: 0, ditarik: 2 });
    expect(k1 + k2).toBe(31);
    const r = laporanUmkm(
      [
        { produkId: "k", produk: "Keripik", tokoKey: "d", toko: "Dimas", selesai: k1, laku: 19, dibuang: 0, hargaJual: 12000, hargaSetor: 9600, modal: null },
        { produkId: "k", produk: "Keripik", tokoKey: "d", toko: "Dimas", selesai: k2, laku: 10, dibuang: 0, hargaJual: 12000, hargaSetor: 9600, modal: null },
      ],
      0,
    );
    expect(r.persenLaku).toBe(94); // 29 dari 31, bukan 29 dari 43
  });
  it("rentang periode", () => {
    expect(rentangPeriode("minggu", "2026-12-17")).toEqual({ awal: "2026-12-14", akhir: "2026-12-17" });
    expect(rentangPeriode("bulan_lalu", "2026-12-17")).toEqual({ awal: "2026-11-01", akhir: "2026-11-30" });
  });
});

describe("saran produksi", () => {
  it("contoh: (18+22+20+24)/4 × 1,1 ≈ 23", () => {
    // 17 Des 2026 Kamis; Kamis sebelumnya: 10, 3 Des, 26, 19 Nov.
    const r = [
      { tanggal: "2026-12-10", laku: 18 },
      { tanggal: "2026-12-03", laku: 22 },
      { tanggal: "2026-11-26", laku: 20 },
      { tanggal: "2026-11-19", laku: 24 },
      { tanggal: "2026-12-15", laku: 99 },
    ];
    expect(saranPerToko(r, "2026-12-17")).toBe(23);
  });
  it("tanpa data → null", () => {
    expect(saranPerToko([], "2026-12-17")).toBeNull();
  });
});

import { wilayahDariAlamat } from "@/lib/profil/wilayah";

describe("wilayah dari Nominatim", () => {
  it("kelurahan dan kota tanpa awalan", () => {
    expect(wilayahDariAlamat({ village: "Kelurahan Rungkut Kidul", city: "Kota Surabaya" })).toEqual({ kelurahan: "Rungkut Kidul", kota: "Surabaya" });
    expect(wilayahDariAlamat({ suburb: "Kedungdoro", county: "Kabupaten Sidoarjo" })).toEqual({ kelurahan: "Kedungdoro", kota: "Sidoarjo" });
  });
  it("nama jalan untuk alamat toko", () => {
    expect(wilayahDariAlamat({ road: "Jalan Gubeng Kertajaya", house_number: "12", suburb: "Gubeng", city: "Surabaya" }))
      .toEqual({ kelurahan: "Gubeng", kota: "Surabaya", jalan: "Jalan Gubeng Kertajaya No. 12" });
  });
});

import { bacaRentangLaporan, rentangKustom, tanggalSah } from "@/lib/laporan/akuntansi";

describe("rentang laporan pilihan sendiri", () => {
  it("tanggal tertukar dibalik dan masa depan dipotong ke hari ini", () => {
    expect(rentangKustom("2026-12-20", "2026-12-01", "2026-12-15")).toEqual({ awal: "2026-12-01", akhir: "2026-12-15" });
  });
  it("paling panjang 366 hari", () => {
    expect(rentangKustom("2020-01-01", "2026-12-15", "2026-12-15")).toEqual({ awal: "2025-12-15", akhir: "2026-12-15" });
  });
  it("tanggal tidak ada di kalender ditolak", () => {
    expect(tanggalSah("2026-02-30")).toBeUndefined();
    expect(rentangKustom("2026-02-30", "2026-03-01", "2026-12-15")).toBeNull();
  });
  it("tanpa rentang kembali ke periode cepat", () => {
    expect(bacaRentangLaporan({ periode: "minggu" }, "2026-12-16")).toEqual({ periode: "minggu", awal: "2026-12-14", akhir: "2026-12-16" });
    expect(bacaRentangLaporan({ dari: "2026-12-01", sampai: "2026-12-10" }, "2026-12-16").periode).toBe("kustom");
  });
});
