import "server-only";
import { titikDariEwkb } from "@/lib/peta/titik";
import { cache } from "react";
import { buatKlienServer } from "@/server/supabase/server";

// Modul baca profil awal. Dipanggil dari Server Component untuk menentukan apakah
// pengguna masih perlu melewati onboarding.

export const ambilProfilUmkm = cache(async (penggunaId: string) => {
  const supabase = await buatKlienServer();
  const { data } = await supabase
    .from("umkm")
    .select("nama_usaha, lama_usaha, kelurahan, kota, umkm_privat(rentang_omzet, lokasi, alamat)")
    .eq("id", penggunaId)
    .maybeSingle();
  if (!data) return null;

  // Relasi satu-satu dapat dikembalikan sebagai objek atau array tergantung tipe yang dibuat.
  const privat = Array.isArray(data.umkm_privat) ? data.umkm_privat[0] : data.umkm_privat;
  return {
    namaUsaha: data.nama_usaha as string,
    lamaUsaha: (data.lama_usaha ?? undefined) as string | undefined,
    alamat: (privat?.alamat as string | null) ?? "",
    kelurahan: data.kelurahan as string,
    kota: data.kota as string,
    rentangOmzet: (privat?.rentang_omzet as string | undefined) ?? "",
    adaLokasi: privat?.lokasi != null,
    titik: titikDariEwkb(privat?.lokasi),
  };
});

export async function jumlahProdukSaya(penggunaId: string): Promise<number> {
  const supabase = await buatKlienServer();
  const { count } = await supabase
    .from("produk")
    .select("id", { count: "exact", head: true })
    .eq("umkm_id", penggunaId);
  return count ?? 0;
}

export async function ambilLabelMerintis(penggunaId: string) {
  const { labelAktif } = await import("@/server/reputasi/queries");
  const label = (await labelAktif()).get(penggunaId);
  return label ? { mulaiPada: new Date(label.mulai_pada), berlakuSampai: new Date(label.berlaku_sampai) } : null;
}

export const ambilProfilToko = cache(async (penggunaId: string) => {
  const supabase = await buatKlienServer();
  const { data } = await supabase
    .from("toko")
    .select(
      "nama, jenis, alamat, keterangan_lokasi, kelurahan, kota, lokasi, kategori_diterima, komisi_persen, jadwal_setor, kapasitas_rak",
    )
    .eq("id", penggunaId)
    .maybeSingle();
  if (!data) return null;
  return {
    nama: data.nama as string,
    jenis: data.jenis as string,
    alamat: data.alamat as string,
    keteranganLokasi: data.keterangan_lokasi ?? "",
    kelurahan: (data.kelurahan as string | null) ?? "",
    kota: data.kota as string,
    kategori: (data.kategori_diterima as string[] | null) ?? [],
    komisi: data.komisi_persen == null ? "" : String(data.komisi_persen),
    jadwalSetor: (data.jadwal_setor as string | null) ?? "",
    kapasitasRak: (data.kapasitas_rak as string | null) ?? "",
    adaLokasi: data.lokasi != null,
    titik: titikDariEwkb(data.lokasi),
  };
});

// Profil menerima titipan untuk halaman profil toko.
export async function ambilProfilTitipan(penggunaId: string) {
  const supabase = await buatKlienServer();
  const { data } = await supabase
    .from("toko")
    .select(
      "nama, jenis, alamat, kelurahan, kota, menerima_titipan, kategori_diterima, kapasitas_rak, komisi_persen, jam_buka, tipe_pengunjung, jadwal_setor, aturan_retur, deskripsi, lokasi_terverifikasi",
    )
    .eq("id", penggunaId)
    .maybeSingle();
  if (!data) return null;
  // "07.00–21.00" dipecah untuk dua input jam.
  const [jamBuka = "", jamTutup = ""] = ((data.jam_buka as string | null) ?? "").split("–");
  return {
    nama: data.nama as string,
    jenis: data.jenis as string,
    alamat: data.alamat as string,
    kelurahan: (data.kelurahan as string | null) ?? "",
    kota: data.kota as string,
    menerimaTitipan: data.menerima_titipan as boolean,
    lokasiTerverifikasi: data.lokasi_terverifikasi as boolean,
    kategori: (data.kategori_diterima as string[] | null) ?? [],
    kapasitasRak: (data.kapasitas_rak as string | null) ?? "",
    komisi: data.komisi_persen == null ? "" : String(data.komisi_persen),
    jamBuka: jamBuka.replace(".", ":"),
    jamTutup: jamTutup.replace(".", ":"),
    pengunjung: (data.tipe_pengunjung as string[] | null) ?? [],
    jadwalSetor: (data.jadwal_setor as string | null) ?? "",
    aturanRetur: (data.aturan_retur as string | null) ?? "",
    deskripsi: (data.deskripsi as string | null) ?? "",
  };
}
