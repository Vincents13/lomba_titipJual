import { describe, expect, it } from "vitest";
import { dalamJamLayanan } from "./layanan";

// Waktu ditulis dalam UTC; WIB = UTC+7.
describe("dalamJamLayanan", () => {
  it("Rabu 08.00 WIB sudah buka", () => expect(dalamJamLayanan(new Date("2026-12-16T01:00:00Z"))).toBe(true));
  it("Rabu 07.59 WIB belum buka", () => expect(dalamJamLayanan(new Date("2026-12-16T00:59:00Z"))).toBe(false));
  it("Rabu 19.59 WIB masih buka", () => expect(dalamJamLayanan(new Date("2026-12-16T12:59:00Z"))).toBe(true));
  it("Rabu 20.00 WIB sudah tutup", () => expect(dalamJamLayanan(new Date("2026-12-16T13:00:00Z"))).toBe(false));
  it("Minggu siang WIB tutup", () => expect(dalamJamLayanan(new Date("2026-12-20T05:00:00Z"))).toBe(false));
  it("Sabtu 23.30 UTC sudah Minggu 06.30 WIB, tutup", () => expect(dalamJamLayanan(new Date("2026-12-19T23:30:00Z"))).toBe(false));
  it("Minggu 18.00 UTC sudah Senin 01.00 WIB, belum buka", () => expect(dalamJamLayanan(new Date("2026-12-20T18:00:00Z"))).toBe(false));
});
