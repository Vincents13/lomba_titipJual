"use server";

// Server Actions kemitraan dan kontrak. Setiap aksi memeriksa sesi dan peran sendiri,
// memvalidasi isian, lalu memanggil fungsi database yang menjaga semua aturan
// (siapa boleh menyetujui, versi mana yang berlaku) di dalam satu transaksi.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { StatusForm } from "@/lib/auth/skema";
import { adalahUuid, bacaItemKontrak, skemaKetentuanKontrak, skemaTokoMandiri } from "@/lib/kemitraan/skema";
import type { Peran } from "@/lib/auth/peran";
import { wajibMasuk, wajibPeran } from "@/server/auth/sesi";
import { buatKlienServer } from "@/server/supabase/server";

export type StatusKontrak = StatusForm<string>;
export type StatusAksi = { pesan?: string };

const PESAN_GAGAL = "Gagal menyimpan. Periksa koneksi internet, lalu coba lagi.";

// Pesan dari database untuk pelanggaran aturan sudah ditulis untuk pengguna.
function pesanDariDatabase(error: { code?: string; message: string }): string {
  if (error.code === "P0001" || error.code === "22023" || error.code === "23505") return error.message;
  if (error.code === "42501") return "Kamu tidak punya akses untuk melakukan ini.";
  return PESAN_GAGAL;
}

function teks(formData: FormData, nama: string): string | undefined {
  const nilai = formData.get(nama);
  return typeof nilai === "string" && nilai.trim() !== "" ? nilai : undefined;
}

function jalurDetail(peran: Peran, kemitraanId: string) {
  return peran === "umkm" ? `/umkm/kemitraan/${kemitraanId}` : `/toko/pengajuan/${kemitraanId}`;
}

// Halaman tujuan setelah aksi. Kemitraan dengan toko mandiri punya halamannya sendiri.
async function jalurSetelahAksi(peran: Peran, kemitraanId: string) {
  if (peran === "umkm") {
    const supabase = await buatKlienServer();
    const { data } = await supabase.from("kemitraan").select("toko_mandiri_id").eq("id", kemitraanId).maybeSingle();
    if (data?.toko_mandiri_id) return `/umkm/toko-mandiri/${kemitraanId}`;
  }
  return jalurDetail(peran, kemitraanId);
}

async function wajibPihak(): Promise<{ id: string; peran: Peran }> {
  const pengguna = await wajibMasuk();
  if (pengguna.peran !== "umkm" && pengguna.peran !== "toko") redirect("/pilih-peran");
  return { id: pengguna.id, peran: pengguna.peran };
}

// Membaca isi form kontrak. Mengembalikan galat per kolom bila ada yang salah.
function bacaFormKontrak(formData: FormData) {
  const { item, galat } = bacaItemKontrak(formData);
  const ketentuan = skemaKetentuanKontrak.safeParse({
    jenisJatuhTempo: teks(formData, "jenisJatuhTempo"),
    jatuhTempoHari: teks(formData, "jatuhTempoHari"),
    jatuhTempoTanggal: teks(formData, "jatuhTempoTanggal"),
    aturanRetur: teks(formData, "aturanRetur"),
    catatan: teks(formData, "catatan"),
    pesan: teks(formData, "pesan"),
  });
  if (!ketentuan.success) {
    for (const isu of ketentuan.error.issues) {
      const kolom = String(isu.path[0] ?? "umum");
      const kunci = kolom === "jatuhTempoHari" || kolom === "jatuhTempoTanggal" ? "jatuhTempo" : kolom;
      if (!galat[kunci]) galat[kunci] = isu.message;
    }
  }
  if (Object.keys(galat).length > 0 || !ketentuan.success) return { galat } as const;
  return { item, ketentuan: ketentuan.data } as const;
}

// ---------------------------------------------------------------------------
// UMKM: ajukan titip ke toko
// ---------------------------------------------------------------------------

export async function ajukanKemitraan(_sebelumnya: StatusKontrak, formData: FormData): Promise<StatusKontrak> {
  await wajibPeran("umkm");
  const tokoId = formData.get("tokoId");
  if (!adalahUuid(tokoId)) return { pesan: "Toko tidak ditemukan. Pilih toko lagi." };

  const hasil = bacaFormKontrak(formData);
  if ("galat" in hasil) return { galat: hasil.galat, pesan: "Periksa lagi isian yang ditandai." };

  const k = hasil.ketentuan;
  const supabase = await buatKlienServer();
  const { data, error } = await supabase.rpc("ajukan_kemitraan", {
    p_toko_id: tokoId,
    p_item: hasil.item,
    p_jenis_jatuh_tempo: k.jenisJatuhTempo,
    p_jatuh_tempo_hari: k.jenisJatuhTempo === "h_plus" ? k.jatuhTempoHari : undefined,
    p_jatuh_tempo_tanggal: k.jenisJatuhTempo === "tanggal_tetap" ? k.jatuhTempoTanggal : undefined,
    p_aturan_retur: k.aturanRetur,
    p_catatan: k.catatan,
    p_pesan: k.pesan,
  });
  if (error || !data) return { pesan: error ? pesanDariDatabase(error) : PESAN_GAGAL };

  redirect(`/umkm/kemitraan/${data}?baru=1`);
}

// ---------------------------------------------------------------------------
// Kedua pihak: usulkan versi baru
// ---------------------------------------------------------------------------

export async function usulkanPerubahan(_sebelumnya: StatusKontrak, formData: FormData): Promise<StatusKontrak> {
  const pengguna = await wajibPihak();
  const kemitraanId = formData.get("kemitraanId");
  if (!adalahUuid(kemitraanId)) return { pesan: "Kemitraan tidak ditemukan." };

  const hasil = bacaFormKontrak(formData);
  if ("galat" in hasil) return { galat: hasil.galat, pesan: "Periksa lagi isian yang ditandai." };

  const k = hasil.ketentuan;
  const supabase = await buatKlienServer();
  const { error } = await supabase.rpc("usulkan_perubahan_kontrak", {
    p_kemitraan_id: kemitraanId,
    p_item: hasil.item,
    p_jenis_jatuh_tempo: k.jenisJatuhTempo,
    p_jatuh_tempo_hari: k.jenisJatuhTempo === "h_plus" ? k.jatuhTempoHari : undefined,
    p_jatuh_tempo_tanggal: k.jenisJatuhTempo === "tanggal_tetap" ? k.jatuhTempoTanggal : undefined,
    p_aturan_retur: k.aturanRetur,
    p_catatan: k.catatan,
  });
  if (error) return { pesan: pesanDariDatabase(error) };

  redirect(await jalurSetelahAksi(pengguna.peran, kemitraanId));
}

// ---------------------------------------------------------------------------
// Tombol pada halaman detail
// ---------------------------------------------------------------------------

export async function setujuiKontrak(_sebelumnya: StatusAksi, formData: FormData): Promise<StatusAksi> {
  const pengguna = await wajibPihak();
  const kontrakId = formData.get("kontrakId");
  const kemitraanId = formData.get("kemitraanId");
  if (!adalahUuid(kontrakId) || !adalahUuid(kemitraanId)) return { pesan: "Kontrak tidak ditemukan." };

  const supabase = await buatKlienServer();
  const { error } = await supabase.rpc("setujui_kontrak", { p_kontrak_id: kontrakId });
  if (error) return { pesan: pesanDariDatabase(error) };

  redirect(jalurDetail(pengguna.peran, kemitraanId));
}

export async function tolakKontrak(_sebelumnya: StatusAksi, formData: FormData): Promise<StatusAksi> {
  const pengguna = await wajibPihak();
  const kontrakId = formData.get("kontrakId");
  const kemitraanId = formData.get("kemitraanId");
  if (!adalahUuid(kontrakId) || !adalahUuid(kemitraanId)) return { pesan: "Kontrak tidak ditemukan." };
  const alasan = teks(formData, "alasan")?.trim().slice(0, 500);

  const supabase = await buatKlienServer();
  const { error } = await supabase.rpc("tolak_kontrak", { p_kontrak_id: kontrakId, p_alasan: alasan });
  if (error) return { pesan: pesanDariDatabase(error) };

  redirect(jalurDetail(pengguna.peran, kemitraanId));
}

export async function batalkanPengajuan(_sebelumnya: StatusAksi, formData: FormData): Promise<StatusAksi> {
  await wajibPeran("umkm");
  const kemitraanId = formData.get("kemitraanId");
  if (!adalahUuid(kemitraanId)) return { pesan: "Pengajuan tidak ditemukan." };

  const supabase = await buatKlienServer();
  const { error } = await supabase.rpc("batalkan_pengajuan", { p_kemitraan_id: kemitraanId });
  if (error) return { pesan: pesanDariDatabase(error) };

  redirect(jalurDetail("umkm", kemitraanId));
}

export async function akhiriKemitraan(_sebelumnya: StatusAksi, formData: FormData): Promise<StatusAksi> {
  const pengguna = await wajibPihak();
  const kemitraanId = formData.get("kemitraanId");
  if (!adalahUuid(kemitraanId)) return { pesan: "Kemitraan tidak ditemukan." };

  const supabase = await buatKlienServer();
  const { error } = await supabase.rpc("akhiri_kemitraan", { p_kemitraan_id: kemitraanId });
  if (error) return { pesan: pesanDariDatabase(error) };

  redirect(await jalurSetelahAksi(pengguna.peran, kemitraanId));
}

// ---------------------------------------------------------------------------
// UMKM: toko mandiri dan kesepakatan catatan
// ---------------------------------------------------------------------------

function bacaDataTokoMandiri(formData: FormData) {
  return skemaTokoMandiri.safeParse({
    namaToko: teks(formData, "namaToko") ?? "",
    namaPemilik: teks(formData, "namaPemilik"),
    noWa: teks(formData, "noWa"),
    alamat: teks(formData, "alamat"),
    catatanToko: teks(formData, "catatanToko"),
    lat: teks(formData, "lat"),
    lng: teks(formData, "lng"),
  });
}

function galatData(error: { issues: Array<{ path: PropertyKey[]; message: string }> }) {
  const galat: Record<string, string> = {};
  for (const isu of error.issues) {
    const kolom = String(isu.path[0] ?? "umum");
    if (!galat[kolom]) galat[kolom] = isu.message;
  }
  return galat;
}

// Catat toko langganan tanpa akun beserta kesepakatan versi 1. Langsung aktif.
export async function catatTokoMandiri(_sebelumnya: StatusKontrak, formData: FormData): Promise<StatusKontrak> {
  await wajibPeran("umkm");
  const data = bacaDataTokoMandiri(formData);
  const kontrak = bacaFormKontrak(formData);
  if (!data.success || "galat" in kontrak) {
    return {
      galat: { ...(data.success ? {} : galatData(data.error)), ...("galat" in kontrak ? kontrak.galat : {}) },
      pesan: "Periksa lagi isian yang ditandai.",
    };
  }

  const d = data.data;
  const k = kontrak.ketentuan;
  const supabase = await buatKlienServer();
  const { data: id, error } = await supabase.rpc("catat_toko_mandiri", {
    p_nama: d.namaToko,
    p_item: kontrak.item,
    p_jenis_jatuh_tempo: k.jenisJatuhTempo,
    p_jatuh_tempo_hari: k.jenisJatuhTempo === "h_plus" ? k.jatuhTempoHari : undefined,
    p_jatuh_tempo_tanggal: k.jenisJatuhTempo === "tanggal_tetap" ? k.jatuhTempoTanggal : undefined,
    p_aturan_retur: k.aturanRetur,
    p_catatan: k.catatan,
    p_nama_pemilik: d.namaPemilik,
    p_no_wa: d.noWa,
    p_alamat: d.alamat,
    p_lat: d.lat,
    p_lng: d.lng,
    p_catatan_toko: d.catatanToko,
  });
  if (error || !id) return { pesan: error ? pesanDariDatabase(error) : PESAN_GAGAL };

  redirect(`/umkm/toko-mandiri/${id}?baru=1`);
}

// Catat toko mandiri tanpa kontrak (keputusan pemilik 15 Des 2026): data toko + lama titip.
// Database membuat kemitraan aktif dengan jadwal bayar tiap kunjungan.
export async function tambahTokoMandiri(_sebelumnya: StatusKontrak, formData: FormData): Promise<StatusKontrak> {
  await wajibPeran("umkm");
  const data = bacaDataTokoMandiri(formData);
  const lamaTeks = teks(formData, "lamaTitip");
  const lama = lamaTeks === undefined ? null : Number(lamaTeks);
  const galatLama = lama !== null && (!Number.isInteger(lama) || lama < 1 || lama > 60) ? "Lama titip 1 sampai 60 hari." : undefined;
  // Dikembalikan saat gagal agar isian tidak hilang (React mengosongkan form setelah aksi).
  const nilai = Object.fromEntries(["namaToko", "namaPemilik", "noWa", "alamat", "catatanToko"].map((k) => [k, teks(formData, k) ?? ""]));
  if (!data.success || galatLama) {
    return {
      galat: { ...(data.success ? {} : galatData(data.error)), ...(galatLama ? { lamaTitip: galatLama } : {}) },
      pesan: "Periksa lagi isian yang ditandai.",
      nilai,
    };
  }
  const d = data.data;
  const supabase = await buatKlienServer();
  const { data: id, error } = await supabase.rpc("tambah_toko_mandiri", {
    p_nama: d.namaToko,
    p_nama_pemilik: d.namaPemilik,
    p_no_wa: d.noWa,
    p_alamat: d.alamat,
    p_lat: d.lat,
    p_lng: d.lng,
    p_catatan_toko: d.catatanToko,
    p_lama_titip: lama ?? undefined,
  });
  if (error || !id) return { pesan: error ? pesanDariDatabase(error) : PESAN_GAGAL, nilai };
  redirect(`/umkm/kemitraan/${id}?baru=1&dari=toko-mandiri`);
}

// Ubah nama, kontak, alamat, pin, dan catatan toko mandiri.
export async function ubahDataTokoMandiri(_sebelumnya: StatusKontrak, formData: FormData): Promise<StatusKontrak> {
  await wajibPeran("umkm");
  const kemitraanId = formData.get("kemitraanId");
  const tokoMandiriId = formData.get("tokoMandiriId");
  if (!adalahUuid(kemitraanId) || !adalahUuid(tokoMandiriId)) return { pesan: "Toko mandiri tidak ditemukan." };

  const data = bacaDataTokoMandiri(formData);
  if (!data.success) return { galat: galatData(data.error), pesan: "Periksa lagi isian yang ditandai." };

  const d = data.data;
  const supabase = await buatKlienServer();
  const { error } = await supabase.rpc("ubah_toko_mandiri", {
    p_toko_mandiri_id: tokoMandiriId,
    p_nama: d.namaToko,
    p_nama_pemilik: d.namaPemilik,
    p_no_wa: d.noWa,
    p_alamat: d.alamat,
    p_lat: d.lat,
    p_lng: d.lng,
    p_catatan_toko: d.catatanToko,
  });
  if (error) return { pesan: pesanDariDatabase(error) };

  redirect(`/umkm/kemitraan/${kemitraanId}`);
}

// ---------------------------------------------------------------------------
// Chat kemitraan
// ---------------------------------------------------------------------------

export type PesanChat = { id: number; pengirimId: string; isi: string; dibuatPada: string };
export type HasilKirimPesan = { pesan: PesanChat } | { galat: string };

// Dipanggil langsung dari panel chat (bukan form action) agar balasan bisa langsung
// ditampilkan. RLS memastikan hanya para pihak kemitraan yang berjalan yang bisa mengirim,
// dan pengirim selalu diisi auth.uid() oleh database.
export async function kirimPesan(kemitraanId: string, isi: string): Promise<HasilKirimPesan> {
  await wajibPihak();
  if (!adalahUuid(kemitraanId)) return { galat: "Kemitraan tidak ditemukan." };
  const teksPesan = typeof isi === "string" ? isi.trim() : "";
  if (teksPesan === "") return { galat: "Tulis pesan dulu." };
  if (teksPesan.length > 2000) return { galat: "Pesan maksimal 2.000 huruf." };

  const supabase = await buatKlienServer();
  const { data, error } = await supabase
    .from("pesan")
    .insert({ kemitraan_id: kemitraanId, isi: teksPesan })
    .select("id, pengirim_id, isi, dibuat_pada")
    .single();
  if (error || !data) {
    if (error?.code === "42501") return { galat: "Pesan tidak bisa dikirim karena kemitraan ini sudah tidak berjalan." };
    return { galat: "Pesan gagal terkirim. Periksa koneksi internet, lalu coba lagi." };
  }
  return {
    pesan: { id: data.id, pengirimId: data.pengirim_id, isi: data.isi, dibuatPada: data.dibuat_pada },
  };
}

// ---------------------------------------------------------------------------
// Ajakan titip: toko mengajak, UMKM menolak (mengajukan memakai ajukanKemitraan)
// ---------------------------------------------------------------------------

export type StatusAjakan = { pesan?: string; berhasil?: boolean };

export async function ajakTitip(_sebelumnya: StatusAjakan, formData: FormData): Promise<StatusAjakan> {
  await wajibPeran("toko");
  const umkmId = formData.get("umkmId");
  const produkId = formData.get("produkId");
  if (!adalahUuid(umkmId)) return { pesan: "UMKM tidak ditemukan." };
  const pesan = teks(formData, "pesan");
  if (pesan && pesan.trim().length > 300) return { pesan: "Pesan ajakan maksimal 300 karakter." };

  const supabase = await buatKlienServer();
  const { error } = await supabase.rpc("ajak_titip", {
    p_umkm_id: umkmId,
    p_produk_id: adalahUuid(produkId) ? produkId : undefined,
    p_pesan: pesan,
  });
  if (error) return { pesan: pesanDariDatabase(error) };
  // Satu ajakan berlaku untuk semua produk UMKM itu: muat ulang kartu lain agar ikut "Ajakan terkirim".
  revalidatePath("/toko/cari", "layout");
  revalidatePath("/jelajah/umkm/[id]", "page");
  return { berhasil: true };
}

export async function tolakAjakan(_sebelumnya: StatusAksi, formData: FormData): Promise<StatusAksi> {
  await wajibPeran("umkm");
  const ajakanId = formData.get("ajakanId");
  if (!adalahUuid(ajakanId)) return { pesan: "Ajakan tidak ditemukan." };

  const supabase = await buatKlienServer();
  const { error } = await supabase.rpc("tolak_ajakan", { p_ajakan_id: ajakanId });
  if (error) return { pesan: pesanDariDatabase(error) };
  redirect("/umkm?ajakan=ditolak");
}
