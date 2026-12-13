import "server-only";
import type { Peran } from "@/lib/auth/peran";
import { adalahUuid } from "@/lib/kemitraan/skema";
import {
  tahapKemitraan,
  type JenisJatuhTempo,
  type StatusKemitraan,
  type StatusVersi,
  type Tahap,
} from "@/lib/kemitraan/format";
import type { KategoriProduk } from "@/lib/profil/pilihan";
import { buatKlienServer } from "@/server/supabase/server";

// Modul baca kemitraan dan kontrak. Semua kueri berjalan sebagai pengguna yang masuk,
// sehingga RLS memastikan hanya para pihak yang bisa membaca kemitraannya.

export type ItemVersi = {
  produkId: string;
  nama: string;
  kategori: KategoriProduk | null;
  hargaJual: number;
  hargaSetor: number;
};

export type VersiKontrak = {
  id: string;
  versi: number;
  status: StatusVersi;
  jenisJatuhTempo: JenisJatuhTempo;
  jatuhTempoHari: number | null;
  jatuhTempoTanggal: number | null;
  aturanRetur: string;
  catatan: string | null;
  diusulkanOleh: string;
  berlakuSejak: string | null;
  ditolakPada: string | null;
  alasanTolak: string | null;
  dibuatPada: string;
  item: ItemVersi[];
};

export type DetailKemitraan = {
  id: string;
  status: StatusKemitraan;
  umkmId: string;
  tokoId: string | null;
  dibuatPada: string;
  diakhiriPada: string | null;
  umkm: { namaUsaha: string; kelurahan: string; kota: string; terverifikasi: boolean };
  toko: {
    nama: string;
    jenis: string;
    kelurahan: string | null;
    kota: string;
    kategoriDiterima: KategoriProduk[];
    menerimaTitipan: boolean;
    terverifikasi: boolean;
  } | null;
  versi: VersiKontrak[];
  berlaku: VersiKontrak | null;
  menunggu: VersiKontrak | null;
  pesan: Array<{ id: number; pengirimId: string; isi: string; dibuatPada: string }>;
};

// Relasi banyak-ke-satu dapat dikembalikan sebagai objek atau array tergantung tipe yang dibuat.
function satu<T>(nilai: T | T[] | null | undefined): T | null {
  if (Array.isArray(nilai)) return nilai[0] ?? null;
  return nilai ?? null;
}

type BarisVersi = {
  id: string;
  kemitraan_id: string;
  versi: number;
  status_versi: string;
  jenis_jatuh_tempo: string;
  jatuh_tempo_hari: number | null;
  jatuh_tempo_tanggal: number | null;
  aturan_retur: string;
  catatan: string | null;
  diusulkan_oleh: string;
  berlaku_sejak: string | null;
  ditolak_pada: string | null;
  alasan_tolak: string | null;
  dibuat_pada: string;
};

export async function ambilVersi(kemitraanIds: string[]): Promise<Map<string, VersiKontrak[]>> {
  const hasil = new Map<string, VersiKontrak[]>();
  if (kemitraanIds.length === 0) return hasil;
  const supabase = await buatKlienServer();

  const { data: baris } = await supabase
    .from("kontrak_dengan_status")
    .select(
      "id, kemitraan_id, versi, status_versi, jenis_jatuh_tempo, jatuh_tempo_hari, jatuh_tempo_tanggal, aturan_retur, catatan, diusulkan_oleh, berlaku_sejak, ditolak_pada, alasan_tolak, dibuat_pada",
    )
    .in("kemitraan_id", kemitraanIds)
    .order("versi");
  const daftar = (baris ?? []) as BarisVersi[];
  if (daftar.length === 0) return hasil;

  const { data: barisItem } = await supabase
    .from("kontrak_item")
    .select("kontrak_id, produk_id, harga_jual, harga_setor, produk:produk_id(nama, kategori)")
    .in(
      "kontrak_id",
      daftar.map((v) => v.id),
    );

  const itemPerKontrak = new Map<string, ItemVersi[]>();
  for (const i of barisItem ?? []) {
    const produk = satu(i.produk as { nama: string; kategori: string } | { nama: string; kategori: string }[] | null);
    const daftarItem = itemPerKontrak.get(i.kontrak_id as string) ?? [];
    daftarItem.push({
      produkId: i.produk_id as string,
      nama: produk?.nama ?? "Produk",
      kategori: (produk?.kategori as KategoriProduk | undefined) ?? null,
      hargaJual: i.harga_jual as number,
      hargaSetor: i.harga_setor as number,
    });
    itemPerKontrak.set(i.kontrak_id as string, daftarItem);
  }

  for (const v of daftar) {
    const daftarVersi = hasil.get(v.kemitraan_id) ?? [];
    daftarVersi.push({
      id: v.id,
      versi: v.versi,
      status: v.status_versi as StatusVersi,
      jenisJatuhTempo: v.jenis_jatuh_tempo as JenisJatuhTempo,
      jatuhTempoHari: v.jatuh_tempo_hari,
      jatuhTempoTanggal: v.jatuh_tempo_tanggal,
      aturanRetur: v.aturan_retur,
      catatan: v.catatan,
      diusulkanOleh: v.diusulkan_oleh,
      berlakuSejak: v.berlaku_sejak,
      ditolakPada: v.ditolak_pada,
      alasanTolak: v.alasan_tolak,
      dibuatPada: v.dibuat_pada,
      item: (itemPerKontrak.get(v.id) ?? []).sort((a, b) => a.nama.localeCompare(b.nama, "id")),
    });
    hasil.set(v.kemitraan_id, daftarVersi);
  }
  return hasil;
}

// Versi berlaku = versi disetujui tertinggi. Versi menunggu = usulan terbaru yang belum dijawab.
export function ringkasVersi(versi: VersiKontrak[]) {
  const disetujui = versi.filter((v) => v.status === "disetujui");
  return {
    berlaku: disetujui.at(-1) ?? null,
    menunggu: versi.find((v) => v.status === "menunggu") ?? null,
  };
}

const KOLOM_KEMITRAAN =
  "id, status, umkm_id, toko_id, dibuat_pada, diakhiri_pada, " +
  "umkm:umkm_id(nama_usaha, kelurahan, kota, terverifikasi_pada), " +
  "toko:toko_id(nama, jenis, kelurahan, kota, kategori_diterima, menerima_titipan, terverifikasi_pada)";

type BarisKemitraan = {
  id: string;
  status: string;
  umkm_id: string;
  toko_id: string | null;
  dibuat_pada: string;
  diakhiri_pada: string | null;
  umkm: unknown;
  toko: unknown;
};

function petaKemitraan(b: BarisKemitraan) {
  const umkm = satu(b.umkm as { nama_usaha: string; kelurahan: string; kota: string; terverifikasi_pada: string | null } | null);
  const toko = satu(
    b.toko as {
      nama: string;
      jenis: string;
      kelurahan: string | null;
      kota: string;
      kategori_diterima: string[];
      menerima_titipan: boolean;
      terverifikasi_pada: string | null;
    } | null,
  );
  return {
    id: b.id,
    status: b.status as StatusKemitraan,
    umkmId: b.umkm_id,
    tokoId: b.toko_id,
    dibuatPada: b.dibuat_pada,
    diakhiriPada: b.diakhiri_pada,
    umkm: {
      namaUsaha: umkm?.nama_usaha ?? "UMKM",
      kelurahan: umkm?.kelurahan ?? "",
      kota: umkm?.kota ?? "",
      terverifikasi: !!umkm?.terverifikasi_pada,
    },
    toko: toko
      ? {
          nama: toko.nama,
          jenis: toko.jenis,
          kelurahan: toko.kelurahan,
          kota: toko.kota,
          kategoriDiterima: (toko.kategori_diterima ?? []) as KategoriProduk[],
          menerimaTitipan: toko.menerima_titipan,
          terverifikasi: !!toko.terverifikasi_pada,
        }
      : null,
  };
}

export async function ambilDetailKemitraan(id: string): Promise<DetailKemitraan | null> {
  if (!adalahUuid(id)) return null;
  const supabase = await buatKlienServer();

  const { data } = await supabase.from("kemitraan").select(KOLOM_KEMITRAAN).eq("id", id).maybeSingle();
  if (!data) return null;
  const dasar = petaKemitraan(data as unknown as BarisKemitraan);

  const versi = (await ambilVersi([id])).get(id) ?? [];
  const { data: pesan } = await supabase
    .from("pesan")
    .select("id, pengirim_id, isi, dibuat_pada")
    .eq("kemitraan_id", id)
    .order("dibuat_pada")
    .limit(100);

  return {
    ...dasar,
    versi,
    ...ringkasVersi(versi),
    pesan: (pesan ?? []).map((p) => ({
      id: p.id as number,
      pengirimId: p.pengirim_id as string,
      isi: p.isi as string,
      dibuatPada: p.dibuat_pada as string,
    })),
  };
}

export type RingkasanKemitraan = {
  id: string;
  status: StatusKemitraan;
  tahap: Tahap;
  pernahAktif: boolean;
  pihakLain: { nama: string; keterangan: string };
  jumlahProduk: number;
  versiTerakhir: number;
  diubahPada: string;
};

// Daftar kemitraan dengan toko terdaftar milik pengguna. Toko mandiri punya halamannya sendiri.
export async function daftarKemitraanSaya(pengguna: { id: string; peran: Peran }): Promise<RingkasanKemitraan[]> {
  const supabase = await buatKlienServer();
  const kolomPemilik = pengguna.peran === "umkm" ? "umkm_id" : "toko_id";
  const { data } = await supabase
    .from("kemitraan")
    .select(KOLOM_KEMITRAAN)
    .eq(kolomPemilik, pengguna.id)
    .not("toko_id", "is", null)
    .order("diubah_pada", { ascending: false })
    .limit(100);
  const daftar = ((data ?? []) as unknown as BarisKemitraan[]).map(petaKemitraan);
  const versiPerKemitraan = await ambilVersi(daftar.map((k) => k.id));

  return daftar.map((k) => {
    const versi = versiPerKemitraan.get(k.id) ?? [];
    const { berlaku, menunggu } = ringkasVersi(versi);
    const acuan = menunggu ?? berlaku ?? versi.at(-1);
    const terakhir = versi.at(-1);
    return {
      id: k.id,
      status: k.status,
      tahap: tahapKemitraan(k.status, menunggu?.diusulkanOleh ?? null, pengguna.id),
      pernahAktif: versi.some((v) => v.status === "disetujui"),
      pihakLain:
        pengguna.peran === "umkm"
          ? { nama: k.toko?.nama ?? "Toko", keterangan: [k.toko?.kelurahan, k.toko?.kota].filter(Boolean).join(", ") }
          : { nama: k.umkm.namaUsaha, keterangan: [k.umkm.kelurahan, k.umkm.kota].filter(Boolean).join(", ") },
      jumlahProduk: acuan?.item.length ?? 0,
      versiTerakhir: terakhir?.versi ?? 0,
      diubahPada: terakhir?.ditolakPada ?? terakhir?.berlakuSejak ?? terakhir?.dibuatPada ?? k.dibuatPada,
    };
  });
}

export type ProdukPilihan = {
  id: string;
  nama: string;
  kategori: KategoriProduk;
  hargaJual: number;
  hargaSetor: number;
};

// Produk aktif sebuah UMKM, dengan harga standar sebagai isian awal kontrak.
// Toko boleh membacanya karena produk aktif terbuka untuk semua pengguna.
export async function produkAktifUmkm(umkmId: string): Promise<ProdukPilihan[]> {
  const supabase = await buatKlienServer();
  const { data } = await supabase
    .from("produk")
    .select("id, nama, kategori, harga_jual, harga_setor_standar")
    .eq("umkm_id", umkmId)
    .eq("aktif", true)
    .order("nama");
  return (data ?? []).map((p) => ({
    id: p.id as string,
    nama: p.nama as string,
    kategori: p.kategori as KategoriProduk,
    hargaJual: p.harga_jual as number,
    hargaSetor: p.harga_setor_standar as number,
  }));
}

export type TokoTujuan = {
  id: string;
  nama: string;
  jenis: string;
  kelurahan: string | null;
  kota: string;
  kategoriDiterima: KategoriProduk[];
  komisiPersen: number | null;
  aturanRetur: string | null;
  menerimaTitipan: boolean;
};

const KOLOM_TOKO = "id, nama, jenis, kelurahan, kota, kategori_diterima, komisi_persen, aturan_retur, menerima_titipan";

function petaToko(t: Record<string, unknown>): TokoTujuan {
  return {
    id: t.id as string,
    nama: t.nama as string,
    jenis: t.jenis as string,
    kelurahan: (t.kelurahan as string | null) ?? null,
    kota: t.kota as string,
    kategoriDiterima: (t.kategori_diterima ?? []) as KategoriProduk[],
    komisiPersen: (t.komisi_persen as number | null) ?? null,
    aturanRetur: (t.aturan_retur as string | null) ?? null,
    menerimaTitipan: t.menerima_titipan as boolean,
  };
}

export async function ambilTokoTujuan(tokoId: string): Promise<TokoTujuan | null> {
  if (!adalahUuid(tokoId)) return null;
  const supabase = await buatKlienServer();
  const { data } = await supabase.from("toko").select(KOLOM_TOKO).eq("id", tokoId).maybeSingle();
  return data ? petaToko(data) : null;
}

// Pilihan toko sementara sampai fitur Cari toko (radius dan peta) tersedia.
export async function daftarTokoMenerima(): Promise<TokoTujuan[]> {
  const supabase = await buatKlienServer();
  const { data } = await supabase
    .from("toko")
    .select(KOLOM_TOKO)
    .eq("menerima_titipan", true)
    .order("nama")
    .limit(50);
  return (data ?? []).map(petaToko);
}

// Kemitraan yang masih berjalan antara UMKM ini dan toko itu, bila ada.
export async function kemitraanBerjalan(umkmId: string, tokoId: string): Promise<string | null> {
  const supabase = await buatKlienServer();
  const { data } = await supabase
    .from("kemitraan")
    .select("id")
    .eq("umkm_id", umkmId)
    .eq("toko_id", tokoId)
    .in("status", ["diajukan", "aktif"])
    .maybeSingle();
  return (data?.id as string | undefined) ?? null;
}

// Aturan retur bawaan dari pengaturan admin, untuk mengisi awal form pengajuan.
export async function aturanReturBawaan(): Promise<string> {
  const supabase = await buatKlienServer();
  const { data } = await supabase.from("pengaturan").select("nilai").eq("kunci", "aturan_retur_bawaan").maybeSingle();
  return typeof data?.nilai === "string" ? data.nilai : "Barang rusak atau kedaluwarsa dikembalikan ke UMKM dan tidak ditagih.";
}
