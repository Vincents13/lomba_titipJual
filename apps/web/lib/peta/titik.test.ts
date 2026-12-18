import { describe, expect, it } from "vitest";
import { titikDariEwkb } from "./titik";

function ewkb(lng: number, lat: number) {
  const b = new DataView(new ArrayBuffer(25));
  b.setUint8(0, 1);
  b.setUint32(1, 0x20000001, true);
  b.setUint32(5, 4326, true);
  b.setFloat64(9, lng, true);
  b.setFloat64(17, lat, true);
  return Array.from(new Uint8Array(b.buffer), (x) => x.toString(16).padStart(2, "0")).join("").toUpperCase();
}

describe("titik dari EWKB", () => {
  it("membaca pin Kedai Dimas", () => {
    expect(titikDariEwkb(ewkb(112.752, -7.279))).toEqual({ lat: -7.279, lng: 112.752 });
  });
  it("menolak isian yang bukan titik", () => {
    expect(titikDariEwkb(null)).toBeNull();
    expect(titikDariEwkb("abc")).toBeNull();
  });
});
