"use server";

// Server Action alur v2. Setiap action memeriksa sesi dan peran sendiri, lalu hanya memvalidasi
// BENTUK isian. Aturan bisnis (komisi minimal, masa titip, kunjungan berurutan, jadwal bayar)
// dijaga fungsi database di supabase/migrations/20261215000100_alur_v2.sql.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adalahUuid } from "@/lib/kemitraan/skema";
import { wajibPeran } from "@/server/auth/sesi";
import { buatKlienServer } from "@/server/supabase/server";
import { bacaLokasi, bilanganBulat, kosong, PESAN_GAGAL, pesanDariDatabase, teks } from "@/server/alur/umum";
import { KATEGORI_PENGELUARAN } from "@/lib/laporan/akuntansi";

export type HasilAksi = { pesan?: string; berhasil?: boolean };

type ItemTitip = { produk_id: string; jumlah: number };

// Baris isian titip: produk[], jumlah[]; baris dengan jumlah 0 dilewati. Harga tidak dikirim dari
// browser: database selalu memakai harga di Produk saya (sama untuk semua toko).
function bacaItemTitip(formData: FormData, awalan = ""): ItemTitip[] | string {
  const produk = formData.getAll(`${awalan}produk`);
  const jumlah = formData.getAll(`${awalan}jumlah`);
  if (jumlah.length !== produk.length) return "Isi jumlah setiap produk.";
  const hasil: ItemTitip[] = [];
  for (let i = 0; i < produk.length; i++) {
    const id = produk[i];
    const n = bilanganBulat(jumlah[i]);
    if (!adalahUuid(id) || n === undefined) return "Isi jumlah setiap produk dengan angka.";
    if (n === 0) continue;
    if (n > 100000) return "Jumlah setiap barang paling banyak 100.000.";
    hasil.push({ produk_id: id, jumlah: n });
  }
  return hasil;
}

// ---------------------------------------------------------------------------
// UMKM: kirim titipan ke toko terdaftar
// ---------------------------------------------------------------------------

export async function kirimTitipan(_s: HasilAksi, formData: FormData): Promise<HasilAksi> {
  await wajibPeran("umkm");
  const tokoId = formData.get("tokoId");
  const idPermintaan = formData.get("idPermintaan");
  if (!adalahUuid(tokoId)) return { pesan: "Toko tidak ditemukan." };
  if (!adalahUuid(idPermintaan)) return { pesan: "Muat ulang halaman, lalu coba lagi." };
  const item = bacaItemTitip(formData);
  if (typeof item === "string") return { pesan: item };
  if (item.length === 0) return { pesan: "Isi jumlah minimal satu produk." };
  const lokasi = bacaLokasi(formData);
  // Kesepakatan titip pertama (dipilih UMKM). Diabaikan database bila kemitraan sudah ada.
  const lamaTitip = formData.get("lamaTitip") ? bilanganBulat(formData.get("lamaTitip")) : null;
  const jadwalBayar = formData.get("jadwalBayar") === "mingguan" ? "mingguan" : "tiap_kunjungan";
  const hariBayar = jadwalBayar === "mingguan" ? bilanganBulat(formData.get("hariBayar")) : null;
  if (lamaTitip !== null && (lamaTitip === undefined || lamaTitip < 1 || lamaTitip > 60)) {
    return { pesan: "Lama titip harus 1 sampai 60 hari." };
  }
  if (jadwalBayar === "mingguan" && (!hariBayar || hariBayar < 1 || hariBayar > 7)) {
    return { pesan: "Pilih hari bayar mingguan." };
  }

  const db = await buatKlienServer();
  const { data, error } = await db.rpc("kirim_titipan", {
    p_toko_id: tokoId,
    p_item: item,
    p_lat: lokasi?.lat ?? kosong<number>(),
    p_lng: lokasi?.lng ?? kosong<number>(),
    p_akurasi: lokasi?.akurasi ?? kosong<number>(),
    p_catatan: teks(formData.get("catatan")) ?? kosong<string>(),
    p_id_permintaan: idPermintaan,
    ...(lamaTitip ? { p_lama_titip: lamaTitip } : {}),
    p_jadwal_bayar: jadwalBayar,
    ...(hariBayar ? { p_hari_bayar: hariBayar } : {}),
  });
  if (error || !data) return { pesan: error ? pesanDariDatabase(error) : PESAN_GAGAL };
  revalidatePath("/umkm", "layout");
  // Kemitraan yang sudah aktif: pengantaran langsung tercatat, tidak menunggu toko.
  const { data: km } = await db.from("kemitraan").select("status").eq("id", data).maybeSingle();
  if (km?.status === "aktif") redirect("/umkm?diantar=1");
  redirect(`/umkm?terkirim=${encodeURIComponent(tokoId)}`);
}

// Pengantaran ke toko mandiri (langsung tercatat).
export async function antarTokoMandiri(_s: HasilAksi, formData: FormData): Promise<HasilAksi> {
  await wajibPeran("umkm");
  const kemitraanId = formData.get("kemitraanId");
  const idPermintaan = formData.get("idPermintaan");
  if (!adalahUuid(kemitraanId)) return { pesan: "Toko tidak ditemukan." };
  if (!adalahUuid(idPermintaan)) return { pesan: "Muat ulang halaman, lalu coba lagi." };
  const item = bacaItemTitip(formData);
  if (typeof item === "string") return { pesan: item };
  if (item.length === 0) return { pesan: "Isi jumlah minimal satu produk." };
  const lokasi = bacaLokasi(formData);

  const db = await buatKlienServer();
  const { error } = await db.rpc("antar_toko_mandiri", {
    p_kemitraan_id: kemitraanId,
    p_item: item,
    p_lat: lokasi?.lat ?? kosong<number>(),
    p_lng: lokasi?.lng ?? kosong<number>(),
    p_akurasi: lokasi?.akurasi ?? kosong<number>(),
    p_catatan: teks(formData.get("catatan")) ?? kosong<string>(),
    p_id_permintaan: idPermintaan,
  });
  if (error) return { pesan: pesanDariDatabase(error) };
  revalidatePath("/umkm", "layout");
  redirect(`/umkm?diantar=1`);
}

// ---------------------------------------------------------------------------
// Toko: terima atau tolak titipan pertama
// ---------------------------------------------------------------------------

export async function terimaTitipan(_s: HasilAksi, formData: FormData): Promise<HasilAksi> {
  await wajibPeran("toko");
  const id = formData.get("kemitraanId");
  if (!adalahUuid(id)) return { pesan: "Titipan tidak ditemukan." };
  const db = await buatKlienServer();
  const { error } = await db.rpc("terima_titipan", { p_kemitraan_id: id });
  if (error) return { pesan: pesanDariDatabase(error) };
  revalidatePath("/toko", "layout");
  return { berhasil: true, pesan: "Titipan diterima. Titipan berikutnya dari UMKM ini langsung tercatat." };
}

export async function tolakTitipan(_s: HasilAksi, formData: FormData): Promise<HasilAksi> {
  await wajibPeran("toko");
  const id = formData.get("kemitraanId");
  if (!adalahUuid(id)) return { pesan: "Titipan tidak ditemukan." };
  const db = await buatKlienServer();
  const { error } = await db.rpc("tolak_titipan", {
    p_kemitraan_id: id,
    p_alasan: teks(formData.get("alasan")) ?? undefined,
  });
  if (error) return { pesan: pesanDariDatabase(error) };
  revalidatePath("/toko", "layout");
  return { berhasil: true, pesan: "Titipan ditolak. UMKM sudah diberi tahu." };
}

// ---------------------------------------------------------------------------
// UMKM: kunjungan (hitung produk yang dipilih, lalu isi ulang) dan revisinya
// ---------------------------------------------------------------------------

// Per produk yang dihitung: tetap = sisa ditinggal di rak, kembali = dibawa pulang (keputusan
// 16 Des). Produk yang tidak dicentang tidak dikirim dan tidak tersentuh.
type IsianHitung = { produk_id: string; tetap: number; kembali: number };

function bacaHitung(formData: FormData): IsianHitung[] | string {
  const produk = formData.getAll("hitung_produk");
  const tetap = formData.getAll("tetap");
  const kembali = formData.getAll("kembali");
  if (kembali.length !== produk.length || tetap.length !== produk.length) {
    return "Isi jumlah masih di rak dan dibawa pulang setiap produk yang dihitung.";
  }
  const hasil: IsianHitung[] = [];
  const dilihat = new Set<string>();
  for (let i = 0; i < produk.length; i++) {
    const id = produk[i];
    const t = bilanganBulat(tetap[i]);
    const k = bilanganBulat(kembali[i]);
    if (!adalahUuid(id) || t === undefined || k === undefined) {
      return "Isi jumlah masih di rak dan dibawa pulang dengan angka.";
    }
    if (dilihat.has(id)) return "Ada produk yang tercantum lebih dari sekali.";
    dilihat.add(id);
    hasil.push({ produk_id: id, tetap: t, kembali: k });
  }
  if (hasil.length === 0) return "Pilih minimal satu produk yang dihitung.";
  return hasil;
}

export async function catatKunjungan(_s: HasilAksi, formData: FormData): Promise<HasilAksi> {
  await wajibPeran("umkm");
  const kemitraanId = formData.get("kemitraanId");
  const idPermintaan = formData.get("idPermintaan");
  if (!adalahUuid(kemitraanId)) return { pesan: "Toko tidak ditemukan." };
  if (!adalahUuid(idPermintaan)) return { pesan: "Muat ulang halaman, lalu coba lagi." };
  const hitung = bacaHitung(formData);
  if (typeof hitung === "string") return { pesan: hitung };
  const isiUlang = bacaItemTitip(formData, "isi_");
  if (typeof isiUlang === "string") return { pesan: isiUlang };
  const lokasi = bacaLokasi(formData);
  const foto = teks(formData.get("fotoNota"), 120);

  const db = await buatKlienServer();
  const { data, error } = await db.rpc("catat_kunjungan", {
    p_kemitraan_id: kemitraanId,
    p_hitung: hitung,
    p_isi_ulang: isiUlang,
    p_lat: lokasi?.lat ?? kosong<number>(),
    p_lng: lokasi?.lng ?? kosong<number>(),
    p_akurasi: lokasi?.akurasi ?? kosong<number>(),
    p_catatan: teks(formData.get("catatan")) ?? kosong<string>(),
    p_id_permintaan: idPermintaan,
    ...(foto ? { p_foto_nota: foto } : {}),
  });
  if (error || !data) return { pesan: error ? pesanDariDatabase(error) : PESAN_GAGAL };

  // Pola nota toko mandiri dari foto: pilihan UMKM disimpan untuk pembacaan berikutnya.
  const tokoMandiriId = formData.get("tokoMandiriId");
  const pola = formData.get("polaNota");
  if (adalahUuid(tokoMandiriId) && typeof pola === "string" && pola.length < 15000) {
    try {
      const isi = JSON.parse(pola);
      if (isi && typeof isi === "object" && !Array.isArray(isi)) {
        const { data: lama } = await db.from("pola_nota").select("pola").eq("toko_mandiri_id", tokoMandiriId).maybeSingle();
        const gabung = { ...((lama?.pola as Record<string, unknown>) ?? {}), ...isi };
        await db.from("pola_nota").upsert({ toko_mandiri_id: tokoMandiriId, pola: gabung, diubah_pada: new Date().toISOString() });
      }
    } catch {
      // Pola hanya bantuan; kunjungan sudah tersimpan.
    }
  }

  revalidatePath("/umkm", "layout");
  redirect(`/umkm/nota/${data}?terkirim=1`);
}

export async function revisiKunjungan(_s: HasilAksi, formData: FormData): Promise<HasilAksi> {
  await wajibPeran("umkm");
  const notaId = formData.get("notaId");
  const versi = bilanganBulat(formData.get("versi"));
  if (!adalahUuid(notaId) || versi === undefined) return { pesan: "Kunjungan tidak ditemukan." };
  const hitung = bacaHitung(formData);
  if (typeof hitung === "string") return { pesan: hitung };
  const alasan = teks(formData.get("alasan"));
  if (!alasan) return { pesan: "Tulis alasan revisi." };
  const db = await buatKlienServer();
  const { data, error } = await db.rpc("revisi_kunjungan", {
    p_nota_id: notaId, p_versi: versi, p_hitung: hitung, p_alasan: alasan,
  });
  if (error) return { pesan: pesanDariDatabase(error) };
  redirect(`/umkm/nota/${notaId}?direvisi=${data}`);
}

// ---------------------------------------------------------------------------
// Tagihan
// ---------------------------------------------------------------------------

export async function bayarTagihan(_s: HasilAksi, formData: FormData): Promise<HasilAksi> {
  await wajibPeran("toko");
  const notaId = formData.get("notaId");
  const metode = formData.get("metode");
  if (!adalahUuid(notaId)) return { pesan: "Tagihan tidak ditemukan." };
  if (metode !== "transfer" && metode !== "tunai") return { pesan: "Pilih cara bayar." };
  const db = await buatKlienServer();
  const { error } = await db.rpc("bayar_tagihan", {
    p_nota_id: notaId,
    p_metode: metode,
    ...(teks(formData.get("catatan")) ? { p_catatan: teks(formData.get("catatan"))! } : {}),
  });
  if (error) return { pesan: pesanDariDatabase(error) };
  revalidatePath("/toko", "layout");
  return { berhasil: true, pesan: "Tercatat sudah dibayar. Menunggu UMKM menandai uang diterima." };
}

export async function terimaTagihan(_s: HasilAksi, formData: FormData): Promise<HasilAksi> {
  await wajibPeran("umkm");
  const notaId = formData.get("notaId");
  const metode = formData.get("metode");
  if (!adalahUuid(notaId)) return { pesan: "Tagihan tidak ditemukan." };
  const db = await buatKlienServer();
  const { error } = await db.rpc("terima_tagihan", {
    p_nota_id: notaId,
    ...(metode === "transfer" || metode === "tunai" ? { p_metode: metode } : {}),
  });
  if (error) return { pesan: pesanDariDatabase(error) };
  revalidatePath("/umkm", "layout");
  return { berhasil: true, pesan: "Tagihan lunas." };
}

export async function tolakBayarTagihan(_s: HasilAksi, formData: FormData): Promise<HasilAksi> {
  await wajibPeran("umkm");
  const notaId = formData.get("notaId");
  if (!adalahUuid(notaId)) return { pesan: "Tagihan tidak ditemukan." };
  const db = await buatKlienServer();
  const alasan = teks(formData.get("alasan"));
  const { error } = await db.rpc("tolak_bayar_tagihan", { p_nota_id: notaId, ...(alasan ? { p_alasan: alasan } : {}) });
  if (error) return { pesan: pesanDariDatabase(error) };
  revalidatePath("/umkm", "layout");
  return { berhasil: true, pesan: "Ditandai belum diterima. Selesaikan dengan toko lewat WhatsApp." };
}

// ---------------------------------------------------------------------------
// Pengeluaran
// ---------------------------------------------------------------------------

export async function catatPengeluaran(_s: HasilAksi, formData: FormData): Promise<HasilAksi> {
  const peran = formData.get("peran") === "toko" ? "toko" : "umkm";
  await wajibPeran(peran);
  const kategori = formData.get("kategori");
  const jumlah = bilanganBulat(formData.get("jumlah"));
  const tanggal = formData.get("tanggal");
  const catatan = teks(formData.get("catatan"), 200);
  if (typeof kategori !== "string" || !(kategori in KATEGORI_PENGELUARAN)) return { pesan: "Pilih jenis pengeluaran." };
  if (jumlah === undefined || jumlah < 1) return { pesan: "Isi jumlah rupiah lebih dari 0." };
  if (kategori === "lainnya" && !catatan) return { pesan: "Tulis catatan untuk pengeluaran lainnya." };
  if (typeof tanggal !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return { pesan: "Pilih tanggal." };
  const db = await buatKlienServer();
  const { error } = await db.from("pengeluaran").insert({ kategori, jumlah, tanggal, catatan });
  if (error) return { pesan: PESAN_GAGAL };
  revalidatePath(`/${peran}/laporan`);
  return { berhasil: true, pesan: "Pengeluaran tersimpan." };
}

export async function hapusPengeluaran(formData: FormData): Promise<void> {
  const peran = formData.get("peran") === "toko" ? "toko" : "umkm";
  await wajibPeran(peran);
  const id = formData.get("id");
  if (!adalahUuid(id)) return;
  const db = await buatKlienServer();
  await db.from("pengeluaran").delete().eq("id", id);
  revalidatePath(`/${peran}/laporan`);
}

// ---------------------------------------------------------------------------
// Toko: operasional (menerima titipan, hari dan jam buka)
// ---------------------------------------------------------------------------

export async function simpanSyarat(_s: HasilAksi, formData: FormData): Promise<HasilAksi> {
  const pengguna = await wajibPeran("toko");
  const hariBuka = formData.getAll("hariBuka").map((h) => bilanganBulat(h)).filter((h): h is number => !!h && h >= 1 && h <= 7);
  const tipe = formData.getAll("tipePengunjung").filter((k): k is string => typeof k === "string");
  const mulai = formData.get("jamMulai");
  const tutup = formData.get("jamTutup");
  const polaJam = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
  const jam = typeof mulai === "string" && typeof tutup === "string" && polaJam.test(mulai) && polaJam.test(tutup)
    ? `${mulai.replace(":", ".")}–${tutup.replace(":", ".")}`
    : null;
  if (hariBuka.length === 0) return { pesan: "Pilih minimal satu hari buka." };

  const db = await buatKlienServer();
  const { error } = await db.from("toko").update({
    menerima_titipan: formData.get("menerima") === "on",
    hari_buka: [...new Set(hariBuka)].sort(),
    tipe_pengunjung: tipe,
    jam_buka: jam,
  }).eq("id", pengguna.id);
  if (error) {
    return { pesan: error.code === "23514" ? "Periksa lagi isian jam dan hari buka." : PESAN_GAGAL };
  }
  revalidatePath("/toko", "layout");
  revalidatePath(`/jelajah/toko/${pengguna.id}`);
  return { berhasil: true, pesan: "Tersimpan." };
}

// ---------------------------------------------------------------------------
// Galeri foto toko (maksimal 8, tampil di /jelajah/toko/[id])
// ---------------------------------------------------------------------------

const GALERI_MAKS = 8;

export async function tambahFotoGaleri(_s: HasilAksi, formData: FormData): Promise<HasilAksi> {
  const pengguna = await wajibPeran("toko");
  const { periksaFoto, unggahFoto, hapusFoto } = await import("@/server/storage/foto");
  const foto = await periksaFoto(formData.get("foto"));
  if (foto.status === "kosong") return { pesan: "Pilih foto dulu." };
  if (foto.status === "galat") return { pesan: foto.galat };
  const db = await buatKlienServer();
  const { data: t } = await db.from("toko").select("foto_paths").eq("id", pengguna.id).single();
  const lama = t?.foto_paths ?? [];
  if (lama.length >= GALERI_MAKS) return { pesan: `Galeri paling banyak ${GALERI_MAKS} foto. Hapus satu dulu.` };
  const jalur = await unggahFoto(db, "toko", pengguna.id, foto);
  if (!jalur) return { pesan: "Foto gagal diunggah. Coba lagi." };
  const { error } = await db.from("toko").update({ foto_paths: [...lama, jalur] }).eq("id", pengguna.id);
  if (error) {
    await hapusFoto(db, "toko", jalur);
    return { pesan: PESAN_GAGAL };
  }
  revalidatePath("/toko/profil");
  revalidatePath(`/jelajah/toko/${pengguna.id}`);
  return { berhasil: true, pesan: "Foto ditambahkan." };
}

export async function hapusFotoGaleri(_s: HasilAksi, formData: FormData): Promise<HasilAksi> {
  const pengguna = await wajibPeran("toko");
  const jalur = teks(formData.get("jalur"), 200);
  // Hanya jalur di folder milik sendiri yang memang tercantum di galeri.
  if (!jalur || !jalur.startsWith(`${pengguna.id}/`)) return { pesan: "Foto tidak ditemukan." };
  const db = await buatKlienServer();
  const { data: t } = await db.from("toko").select("foto_paths").eq("id", pengguna.id).single();
  const lama = t?.foto_paths ?? [];
  if (!lama.includes(jalur)) return { pesan: "Foto tidak ditemukan." };
  const { error } = await db.from("toko").update({ foto_paths: lama.filter((p) => p !== jalur) }).eq("id", pengguna.id);
  if (error) return { pesan: PESAN_GAGAL };
  const { hapusFoto } = await import("@/server/storage/foto");
  await hapusFoto(db, "toko", jalur);
  revalidatePath("/toko/profil");
  revalidatePath(`/jelajah/toko/${pengguna.id}`);
  return { berhasil: true, pesan: "Foto dihapus." };
}

// Galeri foto produk (maksimal 8, selain foto utama). Hanya pemilik produk.
export async function tambahFotoProduk(_s: HasilAksi, formData: FormData): Promise<HasilAksi> {
  const pengguna = await wajibPeran("umkm");
  const produkId = formData.get("produkId");
  if (!adalahUuid(produkId)) return { pesan: "Produk tidak ditemukan." };
  const { periksaFoto, unggahFoto, hapusFoto } = await import("@/server/storage/foto");
  const foto = await periksaFoto(formData.get("foto"));
  if (foto.status === "kosong") return { pesan: "Pilih foto dulu." };
  if (foto.status === "galat") return { pesan: foto.galat };
  const db = await buatKlienServer();
  const { data: p } = await db.from("produk").select("foto_paths").eq("id", produkId).eq("umkm_id", pengguna.id).maybeSingle();
  if (!p) return { pesan: "Produk tidak ditemukan." };
  const lama = p.foto_paths ?? [];
  if (lama.length >= GALERI_MAKS) return { pesan: `Galeri paling banyak ${GALERI_MAKS} foto. Hapus satu dulu.` };
  const jalur = await unggahFoto(db, "produk", pengguna.id, foto);
  if (!jalur) return { pesan: "Foto gagal diunggah. Coba lagi." };
  const { error } = await db.from("produk").update({ foto_paths: [...lama, jalur] }).eq("id", produkId).eq("umkm_id", pengguna.id);
  if (error) {
    await hapusFoto(db, "produk", jalur);
    return { pesan: PESAN_GAGAL };
  }
  revalidatePath(`/umkm/akun/produk/${produkId}`);
  revalidatePath(`/jelajah/umkm/${pengguna.id}`);
  return { berhasil: true, pesan: "Foto ditambahkan." };
}

export async function hapusFotoProduk(_s: HasilAksi, formData: FormData): Promise<HasilAksi> {
  const pengguna = await wajibPeran("umkm");
  const produkId = formData.get("produkId");
  const jalur = teks(formData.get("jalur"), 200);
  if (!adalahUuid(produkId) || !jalur || !jalur.startsWith(`${pengguna.id}/`)) return { pesan: "Foto tidak ditemukan." };
  const db = await buatKlienServer();
  const { data: p } = await db.from("produk").select("foto_paths").eq("id", produkId).eq("umkm_id", pengguna.id).maybeSingle();
  const lama = p?.foto_paths ?? [];
  if (!lama.includes(jalur)) return { pesan: "Foto tidak ditemukan." };
  const { error } = await db.from("produk").update({ foto_paths: lama.filter((x) => x !== jalur) }).eq("id", produkId).eq("umkm_id", pengguna.id);
  if (error) return { pesan: PESAN_GAGAL };
  const { hapusFoto } = await import("@/server/storage/foto");
  await hapusFoto(db, "produk", jalur);
  revalidatePath(`/umkm/akun/produk/${produkId}`);
  revalidatePath(`/jelajah/umkm/${pengguna.id}`);
  return { berhasil: true, pesan: "Foto dihapus." };
}
