// Isi kelurahan dan kota dari titik peta lewat Nominatim (OpenStreetMap), dipanggil dari peramban.
// Kebijakan Nominatim: maksimal 1 permintaan per detik dan wajib menyertakan atribusi OSM.
// Bila gagal, pengguna mengisi manual.
export type Wilayah = { kelurahan: string; kota: string; jalan?: string };

type Alamat = Partial<Record<
  "village" | "suburb" | "quarter" | "neighbourhood" | "hamlet" | "city_district" |
  "city" | "town" | "municipality" | "county" | "regency" | "state_district" | "road" | "house_number",
  string
>>;

export function wilayahDariAlamat(a: Alamat): Wilayah {
  const kelurahan = a.village ?? a.suburb ?? a.quarter ?? a.neighbourhood ?? a.hamlet ?? a.city_district ?? "";
  const kota = (a.city ?? a.town ?? a.municipality ?? a.regency ?? a.county ?? a.state_district ?? "")
    .replace(/^(Kota|Kabupaten)\s+/i, "");
  const hasil: Wilayah = { kelurahan: kelurahan.replace(/^(Kelurahan|Desa)\s+/i, ""), kota };
  // Nama jalan (dan nomor bila ada) untuk mengisi alamat toko dan alamat lengkap UMKM.
  if (a.road) hasil.jalan = a.house_number ? `${a.road} No. ${a.house_number}` : a.road;
  return hasil;
}

export async function cariWilayah(lat: number, lng: number, signal?: AbortSignal): Promise<Wilayah | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&accept-language=id&lat=${lat}&lon=${lng}`;
    const r = await fetch(url, { signal, headers: { Accept: "application/json" } });
    if (!r.ok) return null;
    const data: unknown = await r.json();
    if (!data || typeof data !== "object" || !("address" in data) || typeof data.address !== "object" || !data.address) return null;
    const w = wilayahDariAlamat(data.address as Alamat);
    return w.kelurahan || w.kota ? w : null;
  } catch {
    return null;
  }
}
