import { describe, expect, it } from "vitest";
import { kunciTagihan, tahapBayar } from "./tahap-bayar";

describe("tahap bayar dan kelompok tagihan", () => {
  it("belum dibayar dan bermasalah satu tahap", () => {
    expect(tahapBayar("belum_dibayar")).toBe(tahapBayar("bermasalah"));
  });
  it("nota yang belum dikonfirmasi tidak masuk tagihan", () => {
    expect(tahapBayar("menunggu_konfirmasi")).toBeNull();
    expect(kunciTagihan({ id: "n1", kemitraan_id: "k", jatuh_tempo: "2026-12-16", status: "disanggah" })).toBeNull();
  });
  it("kunjungan baru di hari yang sama tidak bergabung dengan yang sudah lunas", () => {
    // Contoh layar 16 Des: NT-0066 dan NT-0067 lunas, NT-0068 baru, jatuh tempo sama.
    const lunas = kunciTagihan({ id: "n1", kemitraan_id: "k", jatuh_tempo: "2026-12-16", status: "lunas" });
    const baru = kunciTagihan({ id: "n1", kemitraan_id: "k", jatuh_tempo: "2026-12-16", status: "belum_dibayar" });
    expect(lunas).not.toBe(baru);
  });
  it("dua kunjungan lunas yang dibayar terpisah menjadi dua tagihan", () => {
    // Contoh layar 16 Des: NT-0089 dibayar 02.05, NT-0090 dibayar 02.06, jatuh tempo sama.
    const a = kunciTagihan({ id: "a", kemitraan_id: "k", jatuh_tempo: "2026-12-16", status: "lunas",
      pembayaran: [{ ditandai_pada: "2026-12-15T19:05:10+00:00" }] });
    const b = kunciTagihan({ id: "b", kemitraan_id: "k", jatuh_tempo: "2026-12-16", status: "lunas",
      pembayaran: [{ ditandai_pada: "2026-12-15T19:06:40+00:00" }] });
    expect(a).not.toBe(b);
  });
  it("kunjungan yang dibayar sekaligus tetap satu tagihan", () => {
    const bayar = [{ ditandai_pada: "2026-12-15T19:06:40.123456+00:00" }];
    expect(kunciTagihan({ id: "a", kemitraan_id: "k", jatuh_tempo: "2026-12-16", status: "lunas", pembayaran: bayar }))
      .toBe(kunciTagihan({ id: "b", kemitraan_id: "k", jatuh_tempo: "2026-12-16", status: "lunas", pembayaran: bayar }));
  });
  it("yang belum dibayar tetap digabung per jatuh tempo", () => {
    expect(kunciTagihan({ id: "a", kemitraan_id: "k", jatuh_tempo: "2026-12-16", status: "belum_dibayar" }))
      .toBe(kunciTagihan({ id: "b", kemitraan_id: "k", jatuh_tempo: "2026-12-16", status: "bermasalah",
        pembayaran: [{ ditandai_pada: "2026-12-15T19:06:40+00:00" }] }));
  });
  it("yang sudah ditandai bayar terpisah dari kunjungan baru yang belum dibayar", () => {
    expect(kunciTagihan({ id: "n1", kemitraan_id: "k", jatuh_tempo: "2026-12-16", status: "dibayar_menurut_toko" }))
      .not.toBe(kunciTagihan({ id: "n1", kemitraan_id: "k", jatuh_tempo: "2026-12-16", status: "belum_dibayar" }));
  });
});
