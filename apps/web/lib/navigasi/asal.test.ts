import { describe, expect, it } from "vitest";
import { bacaAsal, denganAsal, tautanAsal } from "./asal";

describe("tautan asal", () => {
  it("hanya menerima asal yang dikenal", () => {
    expect(bacaAsal("beranda")).toBe("beranda");
    expect(bacaAsal("https://contoh.com")).toBeNull();
    expect(bacaAsal(["beranda"])).toBeNull();
  });
  it("memakai bawaan bila asal kosong", () => {
    expect(tautanAsal("umkm", null, "riwayat")).toEqual({ href: "/umkm/riwayat?tab=penjualan", label: "Riwayat" });
    expect(tautanAsal("umkm", "beranda", "riwayat")).toEqual({ href: "/umkm", label: "Beranda" });
    expect(tautanAsal("umkm", "toko-mandiri", "beranda")).toEqual({ href: "/umkm/toko-mandiri", label: "Toko mandiri" });
    expect(tautanAsal("toko", "toko-mandiri", "beranda")).toEqual({ href: "/toko", label: "Beranda" });
  });
  it("menambah parameter dari", () => {
    expect(denganAsal("/umkm/nota/1", "beranda")).toBe("/umkm/nota/1?dari=beranda");
    expect(denganAsal("/umkm/nota/1?x=1", "tagihan")).toBe("/umkm/nota/1?x=1&dari=tagihan");
  });
});

describe("asal mitra, notifikasi, akun, dan cari", () => {
  const id = "3f6b2a10-1c2d-4e5f-8a9b-0c1d2e3f4a5b";
  it("menerima mitra-<uuid> dan menolak bentuk lain", () => {
    expect(bacaAsal(`mitra-${id}`)).toBe(`mitra-${id}`);
    expect(bacaAsal("mitra-../../admin")).toBeNull();
    expect(bacaAsal(`mitra-${id}/x`)).toBeNull();
  });
  it("mengarah ke detail mitra sesuai peran", () => {
    expect(tautanAsal("umkm", `mitra-${id}`, "beranda")).toEqual({ href: `/umkm/kemitraan/${id}`, label: "Detail toko" });
    expect(tautanAsal("toko", `mitra-${id}`, "beranda")).toEqual({ href: `/toko/pengajuan/${id}`, label: "Detail UMKM" });
  });
  it("mengarah ke notifikasi, akun, dan cari", () => {
    expect(tautanAsal("toko", "notifikasi", "tagihan")).toEqual({ href: "/toko/notifikasi", label: "Notifikasi" });
    expect(tautanAsal("umkm", "riwayat-bayar", "tagihan")).toEqual({ href: "/umkm/riwayat?tab=pembayaran", label: "Riwayat" });
    expect(tautanAsal("umkm", "akun", "beranda")).toEqual({ href: "/umkm/akun", label: "Akun saya" });
    expect(tautanAsal("umkm", "cari", "akun")).toEqual({ href: "/umkm/cari", label: "Cari toko" });
    expect(tautanAsal("toko", "cari", "akun")).toEqual({ href: "/toko/cari", label: "Cari produk" });
  });
});

