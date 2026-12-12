import { describe, expect, it } from "vitest";
import type { BarisNota } from "@/lib/nota";
import {
  rekapTepatWaktu,
  setorTepatWaktu,
  tingkatLaku,
  untungPerkiraan,
  urutkanKinerja,
  type KinerjaToko,
} from "@/lib/mitra/kinerja";

const baris = (isi: Partial<BarisNota>): BarisNota => ({
  itemId: "x", produkId: "keripik", sisaAwal: 0, retur: 0, ditarik: 0, laku: 0, sisaAkhir: 0,
  hargaJual: 12000, hargaSetor: 9600, subtotal: 0, ...isi,
});

describe("tingkatLaku", () => {
  it("laku dibagi laku + retur + ditarik", () => {
    expect(tingkatLaku(27, 2, 1)).toBeCloseTo(0.9);
  });
  it("kosong bila penyebut 0", () => {
    expect(tingkatLaku(0, 0, 0)).toBeNull();
  });
  it("0 bila ada barang keluar tetapi tidak ada yang laku", () => {
    expect(tingkatLaku(0, 3, 0)).toBe(0);
  });
});

describe("untungPerkiraan", () => {
  it("laku × (harga setor − modal saat ini) per produk", () => {
    // 27 × (9.600 − 6.500) + 8 × (8.000 − 5.200) = 83.700 + 22.400
    const hasil = untungPerkiraan(
      [baris({ produkId: "keripik", laku: 27 }), baris({ produkId: "rempeyek", laku: 8, hargaSetor: 8000 })],
      { keripik: 6500, rempeyek: 5200 },
    );
    expect(hasil).toEqual({ untung: 106100, tanpaModal: [] });
  });
  it("produk tanpa modal dilewati dan dicatat", () => {
    const hasil = untungPerkiraan(
      [
        baris({ produkId: "keripik", laku: 10 }),
        baris({ produkId: "kue", laku: 5, hargaSetor: 4000 }),
        baris({ produkId: "kue", laku: 2, hargaSetor: 4000 }),
      ],
      { keripik: 6500 },
    );
    expect(hasil).toEqual({ untung: 31000, tanpaModal: ["kue"] });
  });
  it("retur tidak mengurangi untung (hanya laku yang dihitung)", () => {
    expect(untungPerkiraan([baris({ laku: 1, retur: 4 })], { keripik: 6500 }).untung).toBe(3100);
  });
});

describe("setorTepatWaktu", () => {
  const hariIni = "2026-12-12";
  it("dibayar pada tanggal jatuh tempo (WIB): tepat", () => {
    // 10 Des 23.30 WIB = 10 Des 16.30 UTC
    expect(
      setorTepatWaktu({ status: "lunas", jatuhTempo: "2026-12-10", bayarPertama: "2026-12-10T16:30:00Z" }, hariIni),
    ).toBe(true);
  });
  it("dibayar sesudah jatuh tempo: tidak tepat", () => {
    // 11 Des 00.30 WIB, walau tanggal UTC masih 10 Des
    expect(
      setorTepatWaktu({ status: "lunas", jatuhTempo: "2026-12-10", bayarPertama: "2026-12-10T17:30:00Z" }, hariIni),
    ).toBe(false);
  });
  it("belum dibayar dan jatuh tempo lewat: tidak tepat", () => {
    expect(setorTepatWaktu({ status: "belum_dibayar", jatuhTempo: "2026-12-11", bayarPertama: null }, hariIni)).toBe(false);
  });
  it("belum dibayar dan jatuh tempo hari ini atau nanti: tidak dihitung", () => {
    expect(setorTepatWaktu({ status: "belum_dibayar", jatuhTempo: "2026-12-12", bayarPertama: null }, hariIni)).toBeNull();
    expect(setorTepatWaktu({ status: "belum_dibayar", jatuhTempo: "2026-12-20", bayarPertama: null }, hariIni)).toBeNull();
  });
  it("ditandai toko tetapi belum diterima UMKM, belum jatuh tempo: tidak dihitung", () => {
    expect(
      setorTepatWaktu({ status: "dibayar_menurut_toko", jatuhTempo: "2026-12-20", bayarPertama: null }, hariIni),
    ).toBeNull();
  });
  it("nota bermasalah atau tanpa jatuh tempo tidak dihitung (sama dengan reputasi)", () => {
    expect(setorTepatWaktu({ status: "bermasalah", jatuhTempo: "2026-12-01", bayarPertama: null }, hariIni)).toBeNull();
    expect(setorTepatWaktu({ status: "menunggu_konfirmasi", jatuhTempo: null, bayarPertama: null }, hariIni)).toBeNull();
  });
  it("rekap menjumlahkan yang dihitung saja", () => {
    expect(
      rekapTepatWaktu(
        [
          { status: "lunas", jatuhTempo: "2026-12-10", bayarPertama: "2026-12-09T03:00:00Z" },
          { status: "lunas", jatuhTempo: "2026-12-05", bayarPertama: "2026-12-08T03:00:00Z" },
          { status: "belum_dibayar", jatuhTempo: "2026-12-01", bayarPertama: null },
          { status: "belum_dibayar", jatuhTempo: "2026-12-30", bayarPertama: null },
        ],
        hariIni,
      ),
    ).toEqual({ tepat: 1, dihitung: 3 });
  });
});

describe("urutkanKinerja", () => {
  const toko = (nama: string, isi: Partial<KinerjaToko>): KinerjaToko => ({
    kemitraanId: nama, nama, mandiri: false, berakhir: false, href: "/", diantar: 0, jumlahNota: 0,
    laku: 0, retur: 0, ditarik: 0, setoran: 0, untung: 0, modalBelumDiisi: false, belumLunas: 0,
    jumlahTerlambat: 0, tepatWaktu: { tepat: 0, dihitung: 0 }, diRak: 0, kunjunganTerakhir: null, ...isi,
  });
  const daftar = [
    toko("Kedai Cahaya", { untung: 50000, laku: 9, retur: 1, belumLunas: 0 }),
    toko("Kedai Dimas", { untung: 120000, laku: 10, retur: 10, belumLunas: 96000 }),
    toko("Warung Ani", { untung: 50000, belumLunas: 20000 }),
  ];
  const nama = (d: KinerjaToko[]) => d.map((k) => k.nama);

  it("untung terbesar dulu, seri urut nama", () => {
    expect(nama(urutkanKinerja(daftar, "untung"))).toEqual(["Kedai Dimas", "Kedai Cahaya", "Warung Ani"]);
  });
  it("paling laku menurut tingkat laku, tanpa data di akhir", () => {
    expect(nama(urutkanKinerja(daftar, "laku"))).toEqual(["Kedai Cahaya", "Kedai Dimas", "Warung Ani"]);
  });
  it("belum lunas terbesar dulu", () => {
    expect(nama(urutkanKinerja(daftar, "belum_lunas"))).toEqual(["Kedai Dimas", "Warung Ani", "Kedai Cahaya"]);
  });
  it("tidak mengubah daftar asal", () => {
    urutkanKinerja(daftar, "belum_lunas");
    expect(nama(daftar)).toEqual(["Kedai Cahaya", "Kedai Dimas", "Warung Ani"]);
  });
});
