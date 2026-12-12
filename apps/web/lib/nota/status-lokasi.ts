// Status lokasi kunjungan (PRD, "Lokasi kunjungan"). Untuk pratinjau di form; status yang
// disimpan tetap dihitung database dengan pengaturan gps_radius_m dan gps_akurasi_maks_m.
import type { StatusLokasi } from "./tipe";

export interface Titik {
  lat: number;
  lng: number;
}

// Jari-jari rata-rata bumi (meter).
const JARI_JARI_BUMI_M = 6_371_008.8;

const radian = (derajat: number) => (derajat * Math.PI) / 180;

// Jarak garis lurus di permukaan bumi (rumus haversine), dalam meter.
export function jarakMeter(a: Titik, b: Titik): number {
  const dLat = radian(b.lat - a.lat);
  const dLng = radian(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radian(a.lat)) * Math.cos(radian(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * JARI_JARI_BUMI_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

function titikSah(t: Titik | null | undefined): t is Titik {
  return (
    t != null &&
    Number.isFinite(t.lat) && Number.isFinite(t.lng) &&
    Math.abs(t.lat) <= 90 && Math.abs(t.lng) <= 180
  );
}

export interface MasukanStatusLokasi {
  lokasi: Titik | null;
  akurasiM: number | null;
  pinToko: Titik | null;
  radiusM?: number;
  akurasiMaksM?: number;
}

// null: toko (mandiri) tanpa pin, posisi disimpan tanpa status.
// tidak_tersedia: GPS gagal/ditolak, atau akurasi lebih buruk dari batas.
// sesuai: jarak ≤ radius (tepat di batas termasuk sesuai). Selain itu di_luar_area.
export function statusLokasi({
  lokasi,
  akurasiM,
  pinToko,
  radiusM = 200,
  akurasiMaksM = 100,
}: MasukanStatusLokasi): StatusLokasi | null {
  if (!titikSah(pinToko)) return null;
  if (!titikSah(lokasi)) return "tidak_tersedia";
  if (akurasiM == null || !Number.isFinite(akurasiM) || akurasiM < 0 || akurasiM > akurasiMaksM) {
    return "tidak_tersedia";
  }
  // Dibulatkan ke sentimeter agar galat pembulatan desimal tidak menggeser hasil tepat di batas.
  const jarak = Math.round(jarakMeter(lokasi, pinToko) * 100) / 100;
  return jarak <= radiusM ? "sesuai" : "di_luar_area";
}
