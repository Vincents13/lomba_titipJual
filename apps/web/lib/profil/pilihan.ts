// Pilihan di form profil dan produk. Nilainya sama persis dengan enum di database
// (supabase/migrations/20261203100000_akun_dan_katalog.sql); labelnya mengikuti prototipe.

export const LAMA_USAHA = ["kurang_1_tahun", "1_2_tahun", "lebih_2_tahun"] as const;
export type LamaUsaha = (typeof LAMA_USAHA)[number];
export const LABEL_LAMA_USAHA: Record<LamaUsaha, string> = {
  kurang_1_tahun: "< 1 tahun",
  "1_2_tahun": "1–2 tahun",
  lebih_2_tahun: "> 2 tahun",
};

export const RENTANG_OMZET = ["kurang_5_juta", "5_25_juta", "lebih_25_juta"] as const;
export type RentangOmzet = (typeof RENTANG_OMZET)[number];
export const LABEL_RENTANG_OMZET: Record<RentangOmzet, string> = {
  kurang_5_juta: "< Rp5 juta",
  "5_25_juta": "Rp5–25 juta",
  lebih_25_juta: "> Rp25 juta",
};

export const JENIS_TOKO = [
  "kafe",
  "kantin",
  "oleh_oleh",
  "minimarket",
  "warung",
  "koperasi",
  "lainnya",
] as const;
export type JenisToko = (typeof JENIS_TOKO)[number];
export const LABEL_JENIS_TOKO: Record<JenisToko, string> = {
  kafe: "Kedai kopi / kafe",
  kantin: "Kantin",
  oleh_oleh: "Toko oleh-oleh",
  minimarket: "Minimarket lokal",
  warung: "Warung",
  koperasi: "Koperasi",
  lainnya: "Lainnya",
};

export const KATEGORI_PRODUK = [
  "camilan",
  "kue_basah",
  "kue_kering",
  "minuman",
  "makanan_berat",
  "lainnya",
] as const;
export type KategoriProduk = (typeof KATEGORI_PRODUK)[number];
export const LABEL_KATEGORI_PRODUK: Record<KategoriProduk, string> = {
  camilan: "Camilan",
  kue_basah: "Kue basah",
  kue_kering: "Kue kering",
  minuman: "Minuman",
  makanan_berat: "Makanan berat",
  lainnya: "Lainnya",
};

export const JADWAL_SETOR = ["harian", "mingguan", "dua_mingguan"] as const;
export type JadwalSetor = (typeof JADWAL_SETOR)[number];
export const LABEL_JADWAL_SETOR: Record<JadwalSetor, string> = {
  harian: "Harian",
  mingguan: "Mingguan",
  dua_mingguan: "Dua mingguan",
};

export const KAPASITAS_RAK = ["kurang_30", "30_50", "lebih_50"] as const;
export type KapasitasRak = (typeof KAPASITAS_RAK)[number];
export const LABEL_KAPASITAS_RAK: Record<KapasitasRak, string> = {
  kurang_30: "< 30 produk",
  "30_50": "30–50 produk",
  lebih_50: "> 50 produk",
};

// Daftar { nilai, label } untuk <select> dan pilihan chip.
export function daftarPilihan<T extends string>(nilai: readonly T[], label: Record<T, string>) {
  return nilai.map((n) => ({ nilai: n, label: label[n] }));
}

// Tipe pengunjung toko. Dikunci constraint toko_tipe_pengunjung_dikenal dan dipakai filter Cari toko.
export const TIPE_PENGUNJUNG = [
  "pelajar",
  "mahasiswa",
  "pekerja_kantor",
  "keluarga",
  "wisatawan",
  "warga_sekitar",
] as const;
export type TipePengunjung = (typeof TIPE_PENGUNJUNG)[number];
export const LABEL_TIPE_PENGUNJUNG: Record<TipePengunjung, string> = {
  pelajar: "Pelajar",
  mahasiswa: "Mahasiswa",
  pekerja_kantor: "Pekerja kantor",
  keluarga: "Keluarga",
  wisatawan: "Wisatawan",
  warga_sekitar: "Warga sekitar",
};
