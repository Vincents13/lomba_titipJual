import { describe, expect, it } from "vitest";
import { pilihAsalSitus } from "./asal-situs";

describe("pilihAsalSitus", () => {
  it("mengutamakan alamat resmi walau header Origin berbeda (cegah tautan reset ke domain lain)", () => {
    expect(pilihAsalSitus("https://titipjual.vercel.app", "https://penipu.example")).toBe("https://titipjual.vercel.app");
  });

  it("membuang garis miring di akhir alamat resmi", () => {
    expect(pilihAsalSitus("https://titipjual.vercel.app/ ", null)).toBe("https://titipjual.vercel.app");
  });

  it("memakai Origin bila alamat resmi kosong (pengembangan lokal)", () => {
    expect(pilihAsalSitus(undefined, "http://localhost:3000")).toBe("http://localhost:3000");
    expect(pilihAsalSitus("  ", "http://192.168.1.5:3000")).toBe("http://192.168.1.5:3000");
  });

  it("menolak Origin yang bukan http/https atau tidak sah", () => {
    expect(pilihAsalSitus(undefined, "javascript:alert(1)")).toBe("");
    expect(pilihAsalSitus(undefined, "null")).toBe("");
    expect(pilihAsalSitus(undefined, null)).toBe("");
  });

  it("hanya mengambil bagian origin, bukan jalur", () => {
    expect(pilihAsalSitus(undefined, "https://contoh.test/jalur?x=1")).toBe("https://contoh.test");
  });
});
