import { describe, expect, it } from "vitest";
import { hitungJatuhTempo, keTanggalWib, statusTampil, tambahHari } from "./jatuh-tempo";

describe("hitungJatuhTempo", () => {
  const hPlus7 = { jenis: "h_plus", hari: 7 } as const;
  const tanggal25 = { jenis: "tanggal_tetap", tanggal: 25 } as const;

  it("h_plus 7: terbit 10 Des, dikonfirmasi 11 Des → 17 Des", () => {
    expect(hitungJatuhTempo(hPlus7, "2026-12-10", "2026-12-11")).toBe("2026-12-17");
  });

  it("h_plus 7: terbit 10 Des, dikonfirmasi 20 Des → 20 Des (tidak lebih awal dari konfirmasi)", () => {
    expect(hitungJatuhTempo(hPlus7, "2026-12-10", "2026-12-20")).toBe("2026-12-20");
  });

  it("h_plus melewati akhir tahun", () => {
    expect(hitungJatuhTempo({ jenis: "h_plus", hari: 14 }, "2026-12-25")).toBe("2027-01-08");
  });

  it("tanggal_tetap 25: terbit 10 Des → 25 Des", () => {
    expect(hitungJatuhTempo(tanggal25, "2026-12-10", "2026-12-10")).toBe("2026-12-25");
  });

  it("tanggal_tetap 25: terbit 27 Des → 25 Jan", () => {
    expect(hitungJatuhTempo(tanggal25, "2026-12-27", "2026-12-28")).toBe("2027-01-25");
  });

  it("tanggal_tetap: terbit tepat pada tanggalnya jatuh tempo hari itu", () => {
    expect(hitungJatuhTempo(tanggal25, "2026-12-25")).toBe("2026-12-25");
  });

  it("tanggal_tetap 28 dari akhir Januari → 28 Feb", () => {
    expect(hitungJatuhTempo({ jenis: "tanggal_tetap", tanggal: 28 }, "2027-01-30")).toBe("2027-02-28");
  });

  it("saat_kunjungan: tanggal terbit, atau tanggal konfirmasi bila lebih akhir", () => {
    expect(hitungJatuhTempo({ jenis: "saat_kunjungan" }, "2026-12-10")).toBe("2026-12-10");
    expect(hitungJatuhTempo({ jenis: "saat_kunjungan" }, "2026-12-10", "2026-12-12")).toBe("2026-12-12");
  });

  it("tanpa tanggal konfirmasi (pratinjau) memakai hasil dari tanggal terbit", () => {
    expect(hitungJatuhTempo(hPlus7, "2026-12-10")).toBe("2026-12-17");
  });

  it("menolak aturan atau tanggal yang tidak valid", () => {
    expect(() => hitungJatuhTempo({ jenis: "h_plus", hari: 0 }, "2026-12-10")).toThrow("1 sampai 90 hari");
    expect(() => hitungJatuhTempo({ jenis: "h_plus" }, "2026-12-10")).toThrow("1 sampai 90 hari");
    expect(() => hitungJatuhTempo({ jenis: "tanggal_tetap", tanggal: 31 }, "2026-12-10")).toThrow("tanggal 1 sampai 28");
    expect(() => hitungJatuhTempo(hPlus7, "10-12-2026")).toThrow("format YYYY-MM-DD");
    expect(() => hitungJatuhTempo(hPlus7, "2026-02-30")).toThrow("format YYYY-MM-DD");
    expect(() => hitungJatuhTempo(hPlus7, "2026-12-10", "besok")).toThrow("format YYYY-MM-DD");
  });
});

describe("statusTampil", () => {
  it("belum_dibayar dan jatuh tempo sudah lewat → terlambat", () => {
    expect(statusTampil("belum_dibayar", "2026-12-17", "2026-12-18")).toBe("terlambat");
  });

  it("belum_dibayar pada hari jatuh tempo belum terlambat", () => {
    expect(statusTampil("belum_dibayar", "2026-12-17", "2026-12-17")).toBe("belum_dibayar");
  });

  it("status lain tetap walau jatuh tempo lewat", () => {
    expect(statusTampil("dibayar_menurut_toko", "2026-12-17", "2026-12-20")).toBe("dibayar_menurut_toko");
    expect(statusTampil("bermasalah", "2026-12-17", "2026-12-20")).toBe("bermasalah");
    expect(statusTampil("lunas", "2026-12-17", "2026-12-20")).toBe("lunas");
  });

  it("nota tanpa jatuh tempo (belum dikonfirmasi) tidak terlambat", () => {
    expect(statusTampil("menunggu_konfirmasi", null, "2026-12-20")).toBe("menunggu_konfirmasi");
  });
});

describe("tanggal WIB", () => {
  it("keTanggalWib memakai kalender Asia/Jakarta", () => {
    expect(keTanggalWib("2026-12-09T16:59:59Z")).toBe("2026-12-09");
    expect(keTanggalWib("2026-12-09T17:00:00Z")).toBe("2026-12-10");
    expect(keTanggalWib(new Date("2026-12-31T20:00:00Z"))).toBe("2027-01-01");
  });

  it("tambahHari melewati bulan dan tahun kabisat", () => {
    expect(tambahHari("2028-02-28", 1)).toBe("2028-02-29");
    expect(tambahHari("2026-12-31", 1)).toBe("2027-01-01");
  });
});
