"use server";

// Server Actions profil awal. Setiap aksi memeriksa sesi dan peran sendiri (tidak
// mengandalkan proxy), memvalidasi isian dengan zod, lalu memanggil fungsi database
// yang menyimpan semuanya dalam satu transaksi dan tunduk pada RLS.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { galatPerKolom, type StatusForm } from "@/lib/auth/skema";
import {
  skemaProduk,
  skemaProfilTitipan,
  skemaProfilToko,
  skemaProfilUmkm,
  type KolomProduk,
  type KolomProfilTitipan,
  type KolomProfilToko,
  type KolomProfilUmkm,
} from "@/lib/profil/skema";
import { wajibPeran } from "@/server/auth/sesi";
import { hapusFoto, periksaFoto, unggahFoto } from "@/server/storage/foto";
import { buatKlienServer } from "@/server/supabase/server";

// Isian teks kosong dianggap tidak diisi.
function teks(formData: FormData, nama: string): string | undefined {
  const nilai = formData.get(nama);
  return typeof nilai === "string" && nilai.trim() !== "" ? nilai : undefined;
}

// Nilai yang dikembalikan ke form agar isian tidak hilang ketika ada galat.
function nilaiTeks<K extends string>(formData: FormData, kolom: readonly K[]) {
  const hasil: Partial<Record<K, string>> = {};
  for (const k of kolom) hasil[k] = teks(formData, k) ?? "";
  return hasil;
}

const PESAN_GAGAL_SIMPAN = "Data gagal disimpan. Periksa koneksi internet, lalu coba lagi.";

// ---------------------------------------------------------------------------
// UMKM langkah 1/2: profil usaha
// ---------------------------------------------------------------------------

export async function simpanProfilUmkm(
  sebelumnya: StatusForm<KolomProfilUmkm>, formData: FormData,
): Promise<StatusForm<KolomProfilUmkm>> {
  return prosesProfilUmkm(sebelumnya, formData, false);
}

export async function ubahProfilUmkm(
  sebelumnya: StatusForm<KolomProfilUmkm>, formData: FormData,
): Promise<StatusForm<KolomProfilUmkm>> {
  return prosesProfilUmkm(sebelumnya, formData, true);
}

async function prosesProfilUmkm(
  _sebelumnya: StatusForm<KolomProfilUmkm>,
  formData: FormData,
  edit: boolean,
): Promise<StatusForm<KolomProfilUmkm>> {
  await wajibPeran("umkm");

  const nilai = nilaiTeks<KolomProfilUmkm>(formData, [
    "namaUsaha",
    "lamaUsaha",
    "rentangOmzet",
    "alamat",
    "kelurahan",
    "kota",
  ]);
  const hasil = skemaProfilUmkm.safeParse({
    ...nilai,
    lamaUsaha: teks(formData, "lamaUsaha") ?? undefined,
    rentangOmzet: teks(formData, "rentangOmzet") ?? undefined,
    lat: teks(formData, "lat"),
    lng: teks(formData, "lng"),
  });
  if (!hasil.success) return { galat: galatPerKolom<KolomProfilUmkm>(hasil.error), nilai };

  const d = hasil.data;
  const supabase = await buatKlienServer();
  const { error } = await supabase.rpc("simpan_profil_umkm", {
    p_nama_usaha: d.namaUsaha,
    p_lama_usaha: (d.lamaUsaha ?? null) as unknown as NonNullable<typeof d.lamaUsaha>,
    p_rentang_omzet: (d.rentangOmzet ?? null) as unknown as NonNullable<typeof d.rentangOmzet>,
    p_kelurahan: d.kelurahan,
    p_kota: d.kota,
    p_lat: d.lat,
    p_lng: d.lng,
    p_alamat: d.alamat,
  });
  if (error) return { pesan: PESAN_GAGAL_SIMPAN, nilai };

  redirect(edit ? "/umkm/akun" : "/umkm/mulai/produk");
}

// ---------------------------------------------------------------------------
// UMKM langkah 2/2: produk pertama
// ---------------------------------------------------------------------------

export async function simpanProdukPertama(
  _sebelumnya: StatusForm<KolomProduk>,
  formData: FormData,
): Promise<StatusForm<KolomProduk>> {
  const pengguna = await wajibPeran("umkm");

  const nilai = nilaiTeks<KolomProduk>(formData, [
    "nama",
    "kategori",
    "hargaJual",
    "hargaSetor",
    "modal",
    "masaSimpan",
    "noPirt",
    "halal",
  ]);
  const hasil = skemaProduk.safeParse({
    ...nilai,
    kategori: teks(formData, "kategori"),
    modal: teks(formData, "modal"),
    noPirt: teks(formData, "noPirt"),
    halal: teks(formData, "halal"),
  });
  const foto = await periksaFoto(formData.get("foto"));

  if (!hasil.success || foto.status === "galat") {
    const galat: Partial<Record<KolomProduk, string>> = hasil.success ? {} : galatPerKolom<KolomProduk>(hasil.error);
    if (foto.status === "galat") galat.foto = foto.galat;
    return { galat, nilai };
  }

  const d = hasil.data;
  const supabase = await buatKlienServer();

  let jalurFoto: string | null = null;
  if (foto.status === "ok") {
    jalurFoto = await unggahFoto(supabase, "produk", pengguna.id, foto);
    if (!jalurFoto) return { galat: { foto: "Foto gagal diunggah. Coba lagi atau lewati dulu." }, nilai };
  }

  const { error } = await supabase.rpc("buat_produk", {
    p_nama: d.nama,
    p_kategori: d.kategori,
    p_harga_jual: d.hargaJual,
    p_harga_setor_standar: d.hargaSetor,
    p_masa_simpan_hari: d.masaSimpan,
    p_modal: d.modal,
    p_no_pirt: d.noPirt,
    p_sertifikat_halal: d.halal,
    p_foto_path: jalurFoto ?? undefined,
  });
  if (error) {
    if (jalurFoto) await hapusFoto(supabase, "produk", jalurFoto);
    return { pesan: PESAN_GAGAL_SIMPAN, nilai };
  }

  redirect("/umkm/mulai/selesai");
}

// ---------------------------------------------------------------------------
// Toko: profil awal (1 langkah)
// ---------------------------------------------------------------------------

export async function simpanProfilToko(
  sebelumnya: StatusForm<KolomProfilToko>, formData: FormData,
): Promise<StatusForm<KolomProfilToko>> {
  return prosesProfilToko(sebelumnya, formData, false);
}

export async function ubahProfilToko(
  sebelumnya: StatusForm<KolomProfilToko>, formData: FormData,
): Promise<StatusForm<KolomProfilToko>> {
  return prosesProfilToko(sebelumnya, formData, true);
}

async function prosesProfilToko(
  _sebelumnya: StatusForm<KolomProfilToko>,
  formData: FormData,
  edit: boolean,
): Promise<StatusForm<KolomProfilToko>> {
  const pengguna = await wajibPeran("toko");

  const kategori = formData.getAll("kategori").filter((k): k is string => typeof k === "string");
  const nilai = {
    ...nilaiTeks<KolomProfilToko>(formData, [
      "nama",
      "jenis",
      "alamat",
      "keteranganLokasi",
      "kelurahan",
      "kota",
      "komisi",
      "kapasitasRak",
    ]),
    // Disimpan sebagai teks dipisah koma untuk mengisi ulang chip yang dicentang.
    kategori: kategori.join(","),
  };
  const hasil = skemaProfilToko.safeParse({
    nama: teks(formData, "nama"),
    jenis: teks(formData, "jenis"),
    alamat: teks(formData, "alamat"),
    keteranganLokasi: teks(formData, "keteranganLokasi"),
    kelurahan: teks(formData, "kelurahan"),
    kota: teks(formData, "kota"),
    kategori,
    komisi: teks(formData, "komisi"),
    kapasitasRak: teks(formData, "kapasitasRak"),
    lat: teks(formData, "lat"),
    lng: teks(formData, "lng"),
  });
  // Foto pertama menjadi foto utama (tampak depan); sisanya (onboarding) masuk galeri toko.
  const semuaFoto = formData.getAll("foto").filter((f) => f instanceof File && f.size > 0).slice(0, 8);
  const foto = await periksaFoto(semuaFoto[0] ?? null);
  const fotoLain = await Promise.all(semuaFoto.slice(1).map((f) => periksaFoto(f)));
  const fotoLainGalat = fotoLain.find((f) => f.status === "galat");

  if (!hasil.success || foto.status === "galat" || fotoLainGalat) {
    const galat: Partial<Record<KolomProfilToko, string>> = hasil.success ? {} : galatPerKolom<KolomProfilToko>(hasil.error);
    if (foto.status === "galat") galat.foto = foto.galat;
    else if (fotoLainGalat?.status === "galat") galat.foto = fotoLainGalat.galat;
    return { galat, nilai };
  }

  const d = hasil.data;
  const supabase = await buatKlienServer();

  let jalurFoto: string | null = null;
  if (foto.status === "ok") {
    jalurFoto = await unggahFoto(supabase, "toko", pengguna.id, foto);
    if (!jalurFoto) return { galat: { foto: "Foto gagal diunggah. Coba lagi atau lewati dulu." }, nilai };
  }

  const { error } = await supabase.rpc("simpan_profil_toko", {
    p_nama: d.nama,
    p_jenis: d.jenis,
    p_alamat: d.alamat,
    p_kelurahan: d.kelurahan ?? "",
    p_kota: d.kota,
    p_lat: d.lat,
    p_lng: d.lng,
    p_kategori_diterima: d.kategori,
    p_komisi_persen: d.komisi,
    // Jadwal setor tidak dipakai lagi (alur v2): UMKM menentukan jadwal bayar per kemitraan.
    p_jadwal_setor: null as unknown as undefined,
    p_kapasitas_rak: d.kapasitasRak,
    p_foto_depan_path: jalurFoto ?? undefined,
    // Selalu dikirim: isian kosong menghapus keterangan lama.
    p_keterangan_lokasi: d.keteranganLokasi ?? "",
  });
  if (error) {
    if (jalurFoto) await hapusFoto(supabase, "toko", jalurFoto);
    if (error.code === "22023") {
      return { galat: { lat: "Tandai lokasi toko dulu. Tekan Tandai saat berada di toko." }, nilai };
    }
    return { pesan: PESAN_GAGAL_SIMPAN, nilai };
  }

  // Foto tambahan ke galeri. Kegagalan unggah satu foto tidak membatalkan profil yang sudah tersimpan.
  const galeri: string[] = [];
  for (const f of fotoLain) {
    if (f.status !== "ok") continue;
    const jalur = await unggahFoto(supabase, "toko", pengguna.id, f);
    if (jalur) galeri.push(jalur);
  }
  if (galeri.length > 0) {
    const { data: t } = await supabase.from("toko").select("foto_paths").eq("id", pengguna.id).single();
    const gabungan = [...(t?.foto_paths ?? []), ...galeri].slice(0, 8);
    const { error: galatGaleri } = await supabase.from("toko").update({ foto_paths: gabungan }).eq("id", pengguna.id);
    if (galatGaleri) for (const j of galeri) await hapusFoto(supabase, "toko", j);
  }

  redirect(edit ? "/toko/profil?tersimpan=1" : "/toko/mulai/selesai");
}

// ---------------------------------------------------------------------------
// Toko: profil menerima titipan dan saklarnya
// ---------------------------------------------------------------------------

export async function simpanProfilTitipan(
  _sebelumnya: StatusForm<KolomProfilTitipan>,
  formData: FormData,
): Promise<StatusForm<KolomProfilTitipan>> {
  const pengguna = await wajibPeran("toko");

  const daftar = (nama: string) => formData.getAll(nama).filter((v): v is string => typeof v === "string");
  const kategori = daftar("kategori");
  const pengunjung = daftar("pengunjung");
  const nilai = {
    ...nilaiTeks<KolomProfilTitipan>(formData, [
      "kapasitasRak",
      "jadwalSetor",
      "komisi",
      "jamBuka",
      "jamTutup",
      "aturanRetur",
      "deskripsi",
    ]),
    kategori: kategori.join(","),
    pengunjung: pengunjung.join(","),
  };
  const hasil = skemaProfilTitipan.safeParse({
    kategori,
    pengunjung,
    kapasitasRak: teks(formData, "kapasitasRak"),
    jadwalSetor: teks(formData, "jadwalSetor"),
    komisi: teks(formData, "komisi"),
    jamBuka: teks(formData, "jamBuka"),
    jamTutup: teks(formData, "jamTutup"),
    aturanRetur: teks(formData, "aturanRetur"),
    deskripsi: teks(formData, "deskripsi"),
  });
  if (!hasil.success) return { galat: galatPerKolom<KolomProfilTitipan>(hasil.error), nilai };

  const d = hasil.data;
  const supabase = await buatKlienServer();
  const { error } = await supabase
    .from("toko")
    .update({
      kategori_diterima: d.kategori,
      kapasitas_rak: d.kapasitasRak ?? null,
      jadwal_setor: d.jadwalSetor ?? null,
      komisi_persen: d.komisi ?? null,
      jam_buka: d.jamBuka && d.jamTutup ? `${d.jamBuka}–${d.jamTutup}` : null,
      tipe_pengunjung: d.pengunjung,
      aturan_retur: d.aturanRetur ?? null,
      deskripsi: d.deskripsi ?? null,
    })
    .eq("id", pengguna.id);
  if (error) return { pesan: PESAN_GAGAL_SIMPAN, nilai };

  revalidatePath("/toko", "layout");
  // Saklar dan aturan memengaruhi hasil Cari toko di sisi UMKM.
  revalidatePath("/umkm/cari", "layout");
  return { berhasil: true, nilai };
}

// Saklar "sedang menerima titipan". Dimatikan: UMKM tidak bisa mengajukan titip baru,
// kemitraan yang sudah berjalan tidak terpengaruh.
export async function ubahSaklarTitipan(
  _sebelumnya: { pesan?: string },
  formData: FormData,
): Promise<{ pesan?: string }> {
  const pengguna = await wajibPeran("toko");
  const nyala = formData.get("nyala") === "1";

  const supabase = await buatKlienServer();
  const { error } = await supabase.from("toko").update({ menerima_titipan: nyala }).eq("id", pengguna.id);
  if (error) return { pesan: PESAN_GAGAL_SIMPAN };

  revalidatePath("/toko", "layout");
  // Saklar dan aturan memengaruhi hasil Cari toko di sisi UMKM.
  revalidatePath("/umkm/cari", "layout");
  return {};
}
