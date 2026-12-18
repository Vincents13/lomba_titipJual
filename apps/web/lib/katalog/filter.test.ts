import { describe, expect, it } from "vitest";
import { bacaFilter, bersihkanKata, jarakKm, jumlahFilter, teksJarak } from "./filter";

describe("filter katalog dari URL", () => {
  it("nilai sah dibaca, nilai asing diabaikan", () => {
    const f = bacaFilter({ q: "keripik%", kategori: "camilan", rating: "70", radius: "5", komisi: "99", jenis: "kafe", urut: "terdekat", lat: "-7.27", lng: "112.75" });
    expect(f.q).toBe("keripik");
    expect(f.kategori).toBe("camilan");
    expect(f.rating).toBe(70);
    expect(f.radius).toBe(5);
    expect(f.komisiMaks).toBeUndefined();
    expect(f.jenis).toBe("kafe");
    expect(f.urutToko).toBe("terdekat");
    expect(f.lat).toBe(-7.27);
    expect(jumlahFilter(f)).toBe(4);
  });
  it("angka slider dibaca dalam batasnya", () => {
    const f = bacaFilter({ rating: "65", radius: "12", komisi: "25" });
    expect([f.rating, f.radius, f.komisiMaks]).toEqual([65, 12, 25]);
    const luar = bacaFilter({ rating: "0", radius: "26", komisi: "7.5" });
    expect([luar.rating, luar.radius, luar.komisiMaks]).toEqual([undefined, undefined, undefined]);
  });
  it("lat tanpa lng diabaikan", () => {
    expect(bacaFilter({ lat: "-7.2" }).lat).toBeUndefined();
  });
  it("kata kunci dibersihkan dari karakter filter", () => {
    expect(bersihkanKata("  a,b(c)%_ ")).toBe("a b c");
  });
});

describe("jarak", () => {
  it("Gubeng ke Rungkut sekitar 6 km", () => {
    const km = jarakKm({ lat: -7.279, lng: 112.752 }, { lat: -7.331, lng: 112.7745 });
    expect(km).toBeGreaterThan(5.5);
    expect(km).toBeLessThan(7);
  });
  it("teks jarak", () => {
    expect(teksJarak(0.23)).toBe("250 m");
    expect(teksJarak(3.46)).toBe("3,5 km");
  });
});
