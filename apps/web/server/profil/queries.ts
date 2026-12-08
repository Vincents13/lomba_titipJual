import "server-only";
import { cache } from "react";
import { buatKlienServer } from "@/server/supabase/server";

// Modul baca profil awal. Dipanggil dari Server Component untuk menentukan apakah
// pengguna masih perlu melewati onboarding.

export const ambilProfilUmkm = cache(async (penggunaId: string) => {
  const supabase = await buatKlienServer();
  const { data } = await supabase
    .from("umkm")
    .select("nama_usaha, lama_usaha, kelurahan, kota, umkm_privat(rentang_omzet, lokasi)")
    .eq("id", penggunaId)
    .maybeSingle();
  if (!data) return null;

  // Relasi satu-satu dapat dikembalikan sebagai objek atau array tergantung tipe yang dibuat.
  const privat = Array.isArray(data.umkm_privat) ? data.umkm_privat[0] : data.umkm_privat;
  return {
    namaUsaha: data.nama_usaha as string,
    lamaUsaha: data.lama_usaha as string,
    kelurahan: data.kelurahan as string,
    kota: data.kota as string,
    rentangOmzet: (privat?.rentang_omzet as string | undefined) ?? "",
    adaLokasi: privat?.lokasi != null,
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
  const supabase = await buatKlienServer();
  const { data } = await supabase
    .from("label_merintis")
    .select("mulai_pada, berakhir_pada")
    .eq("umkm_id", penggunaId)
    .maybeSingle();
  if (!data || data.berakhir_pada) return null;
  return { mulaiPada: new Date(data.mulai_pada as string) };
}

export const ambilProfilToko = cache(async (penggunaId: string) => {
  const supabase = await buatKlienServer();
  const { data } = await supabase
    .from("toko")
    .select(
      "nama, jenis, alamat, kelurahan, kota, lokasi, kategori_diterima, komisi_persen, jadwal_setor, kapasitas_rak",
    )
    .eq("id", penggunaId)
    .maybeSingle();
  if (!data) return null;
  return {
    nama: data.nama as string,
    jenis: data.jenis as string,
    alamat: data.alamat as string,
    kelurahan: (data.kelurahan as string | null) ?? "",
    kota: data.kota as string,
    kategori: (data.kategori_diterima as string[] | null) ?? [],
    komisi: data.komisi_persen == null ? "" : String(data.komisi_persen),
    jadwalSetor: (data.jadwal_setor as string | null) ?? "",
    kapasitasRak: (data.kapasitas_rak as string | null) ?? "",
    adaLokasi: data.lokasi != null,
  };
});
