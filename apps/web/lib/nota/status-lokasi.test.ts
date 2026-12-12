import { describe, expect, it } from "vitest";
import { jarakMeter, statusLokasi, type Titik } from "./status-lokasi";

// Pin Kedai Dimas (data demo).
const pin: Titik = { lat: -7.279, lng: 112.752 };

// Titik sejauh `meter` ke utara dari pin (satu derajat lintang = R·π/180 meter).
const keUtara = (meter: number): Titik => ({
  lat: pin.lat + (meter / 6_371_008.8) * (180 / Math.PI),
  lng: pin.lng,
});

describe("jarakMeter", () => {
  it("titik yang sama berjarak 0", () => {
    expect(jarakMeter(pin, pin)).toBe(0);
  });

  it("mendekati jarak sebenarnya untuk titik yang digeser", () => {
    expect(jarakMeter(pin, keUtara(150))).toBeCloseTo(150, 6);
  });

  it("jarak timur-barat ikut memperhitungkan lintang", () => {
    // Pin demo UMKM dan toko di Surabaya: 5.560 m utara-selatan dan 1.985 m timur-barat,
    // sekitar 5,9 km.
    const umkm = { lat: -7.329, lng: 112.77 };
    expect(jarakMeter(umkm, pin)).toBeGreaterThan(5850);
    expect(jarakMeter(umkm, pin)).toBeLessThan(5950);
  });
});

describe("statusLokasi", () => {
  it("150 m dengan akurasi 50 m → sesuai", () => {
    expect(statusLokasi({ lokasi: keUtara(150), akurasiM: 50, pinToko: pin })).toBe("sesuai");
  });

  it("tepat 200 m → sesuai", () => {
    expect(statusLokasi({ lokasi: keUtara(200), akurasiM: 50, pinToko: pin })).toBe("sesuai");
  });

  it("250 m → di_luar_area", () => {
    expect(statusLokasi({ lokasi: keUtara(250), akurasiM: 50, pinToko: pin })).toBe("di_luar_area");
  });

  it("akurasi 150 m → tidak_tersedia walau dekat", () => {
    expect(statusLokasi({ lokasi: keUtara(10), akurasiM: 150, pinToko: pin })).toBe("tidak_tersedia");
  });

  it("akurasi tepat 100 m masih dinilai", () => {
    expect(statusLokasi({ lokasi: keUtara(10), akurasiM: 100, pinToko: pin })).toBe("sesuai");
  });

  it("lokasi atau akurasi kosong → tidak_tersedia", () => {
    expect(statusLokasi({ lokasi: null, akurasiM: null, pinToko: pin })).toBe("tidak_tersedia");
    expect(statusLokasi({ lokasi: keUtara(10), akurasiM: null, pinToko: pin })).toBe("tidak_tersedia");
    expect(statusLokasi({ lokasi: { lat: Number.NaN, lng: 0 }, akurasiM: 10, pinToko: pin })).toBe("tidak_tersedia");
  });

  it("toko tanpa pin → null", () => {
    expect(statusLokasi({ lokasi: keUtara(10), akurasiM: 10, pinToko: null })).toBeNull();
    expect(statusLokasi({ lokasi: null, akurasiM: null, pinToko: null })).toBeNull();
  });

  it("radius dan akurasi maksimal mengikuti pengaturan", () => {
    expect(statusLokasi({ lokasi: keUtara(250), akurasiM: 50, pinToko: pin, radiusM: 300 })).toBe("sesuai");
    expect(statusLokasi({ lokasi: keUtara(10), akurasiM: 50, pinToko: pin, akurasiMaksM: 30 })).toBe("tidak_tersedia");
  });
});
