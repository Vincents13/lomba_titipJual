import "server-only";
import { adalahUuid } from "@/lib/kemitraan/skema";
import { buatKlienServer } from "@/server/supabase/server";

// Ajakan titip dari toko ke UMKM (lihat migrasi ajakan_titip). Kueri berjalan sebagai pengguna
// yang masuk; RLS hanya memberi akses kepada toko pengirim dan UMKM yang diajak.

// Ajakan menunggu yang lebih tua dari ini dianggap kedaluwarsa (sama dengan aturan database).
const UMUR_AJAKAN_HARI = 14;

function batasMenunggu() {
  return new Date(Date.now() - UMUR_AJAKAN_HARI * 86400000).toISOString();
}

export type AjakanMasuk = {
  id: string;
  tokoId: string;
  namaToko: string;
  wilayahToko: string;
  produkId: string | null;
  namaProduk: string | null;
  pesan: string | null;
  dibuatPada: string;
  /** "menunggu" juga berarti belum kedaluwarsa. */
  status: "menunggu" | "diterima" | "ditolak" | "kedaluwarsa";
};

const KOLOM_AJAKAN =
  "id, status, pesan, dibuat_pada, produk_id, toko:toko!ajakan_titip_toko_id_fkey(id, nama, kelurahan, kota), produk:produk!ajakan_titip_produk_id_fkey(nama)";

type BarisAjakan = {
  id: string;
  status: string;
  pesan: string | null;
  dibuat_pada: string;
  produk_id: string | null;
  toko: { id: string; nama: string; kelurahan: string | null; kota: string } | null;
  produk: { nama: string } | null;
};

function petakan(b: BarisAjakan): AjakanMasuk {
  const kedaluwarsa = b.status === "menunggu" && b.dibuat_pada < batasMenunggu();
  return {
    id: b.id,
    tokoId: b.toko?.id ?? "",
    namaToko: b.toko?.nama ?? "Toko",
    wilayahToko: [b.toko?.kelurahan, b.toko?.kota].filter(Boolean).join(", "),
    produkId: b.produk_id,
    namaProduk: b.produk?.nama ?? null,
    pesan: b.pesan,
    dibuatPada: b.dibuat_pada,
    status: kedaluwarsa ? "kedaluwarsa" : (b.status as AjakanMasuk["status"]),
  };
}

/** Satu ajakan untuk UMKM yang masuk (dipakai form pengajuan ?ajakan=<id>). */
export async function ambilAjakan(id: string): Promise<AjakanMasuk | null> {
  if (!adalahUuid(id)) return null;
  const supabase = await buatKlienServer();
  const { data } = await supabase.from("ajakan_titip").select(KOLOM_AJAKAN).eq("id", id).maybeSingle();
  return data ? petakan(data as BarisAjakan) : null;
}

/** Ajakan yang masih menunggu jawaban UMKM, terbaru di atas. */
export async function ajakanMenungguUmkm(umkmId: string): Promise<AjakanMasuk[]> {
  const supabase = await buatKlienServer();
  const { data } = await supabase
    .from("ajakan_titip")
    .select(KOLOM_AJAKAN)
    .eq("umkm_id", umkmId)
    .eq("status", "menunggu")
    .gte("dibuat_pada", batasMenunggu())
    .order("dibuat_pada", { ascending: false });
  return ((data ?? []) as BarisAjakan[]).map(petakan);
}

// menunggu: ajakan toko belum dijawab UMKM. diajukan: titipan pertama UMKM menunggu jawaban toko.
export type HubunganToko = "menunggu" | "diajukan" | "bermitra";

/**
 * Untuk halaman Cari produk toko: UMKM yang sudah diajak (masih menunggu) atau sudah punya
 * pengajuan/kemitraan berjalan dengan toko ini, supaya tombol Ajak titip tidak ditekan dua kali.
 */
export async function hubunganTokoDenganUmkm(tokoId: string, umkmIds: string[]): Promise<Map<string, HubunganToko>> {
  const hasil = new Map<string, HubunganToko>();
  if (umkmIds.length === 0) return hasil;
  const supabase = await buatKlienServer();
  const [ajakan, mitra] = await Promise.all([
    supabase
      .from("ajakan_titip")
      .select("umkm_id")
      .eq("toko_id", tokoId)
      .eq("status", "menunggu")
      .gte("dibuat_pada", batasMenunggu())
      .in("umkm_id", umkmIds),
    supabase
      .from("kemitraan")
      .select("umkm_id,status")
      .eq("toko_id", tokoId)
      .in("status", ["diajukan", "aktif"])
      .in("umkm_id", umkmIds),
  ]);
  for (const a of ajakan.data ?? []) hasil.set(a.umkm_id, "menunggu");
  for (const m of mitra.data ?? []) {
    if (m.status === "aktif" || hasil.get(m.umkm_id) !== "bermitra") hasil.set(m.umkm_id, m.status === "aktif" ? "bermitra" : "diajukan");
  }
  return hasil;
}
