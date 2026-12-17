import "server-only";
import { buatKlienServer } from "@/server/supabase/server";
import { labelAktif } from "@/server/reputasi/queries";
import { jarakKm, type FilterKatalog } from "@/lib/katalog/filter";
import { titikDariEwkb } from "@/lib/peta/titik";

// Katalog publik /jelajah (SERAH-TERIMA alur A). Bisa dibuka tanpa login: hanya kolom katalog
// publik yang dibaca (RLS anon), penilaian dari RPC penilaian_* yang hanya mengembalikan angka.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const UKURAN = 24;


export type PenilaianToko = { kunjungan: number; jumlahUmkm: number; persenLaku: number | null; persenTepat: number | null; umkmBertahan: number; cukup: boolean };
export type PenilaianProduk = { kunjungan: number; jumlahToko: number; persenLaku: number | null; lakuPerMinggu: number | null; tokoLanjut: number; persenTepatAmbil: number | null; cukup: boolean; perJenis: { jenis: string; persen: number }[] };

async function penilaianToko(db: Awaited<ReturnType<typeof buatKlienServer>>, ids: string[]) {
  const peta = new Map<string, PenilaianToko>();
  if (!ids.length) return peta;
  const { data } = await db.rpc("penilaian_toko", { p_ids: ids });
  for (const r of data ?? []) {
    peta.set(r.id, { kunjungan: r.kunjungan, jumlahUmkm: r.jumlah_umkm, persenLaku: r.persen_laku, persenTepat: r.persen_tepat, umkmBertahan: r.umkm_bertahan, cukup: r.cukup });
  }
  return peta;
}

// {"kafe": 75, "warung": 60} → daftar terurut dari persen tertinggi. Bentuk lain diabaikan.
function bacaPerJenis(nilai: unknown): { jenis: string; persen: number }[] {
  if (!nilai || typeof nilai !== "object" || Array.isArray(nilai)) return [];
  return Object.entries(nilai as Record<string, unknown>)
    .filter((e): e is [string, number] => typeof e[1] === "number")
    .map(([jenis, persen]) => ({ jenis, persen }))
    .sort((a, b) => b.persen - a.persen);
}

async function penilaianProduk(db: Awaited<ReturnType<typeof buatKlienServer>>, ids: string[]) {
  const peta = new Map<string, PenilaianProduk>();
  if (!ids.length) return peta;
  const { data } = await db.rpc("penilaian_produk", { p_ids: ids });
  for (const r of data ?? []) {
    peta.set(r.id, { kunjungan: r.kunjungan, jumlahToko: r.jumlah_toko, persenLaku: r.persen_laku, lakuPerMinggu: r.laku_per_minggu, tokoLanjut: r.toko_lanjut, persenTepatAmbil: r.persen_tepat_ambil, cukup: r.cukup, perJenis: bacaPerJenis(r.per_jenis) });
  }
  return peta;
}

function fotoToko(db: Awaited<ReturnType<typeof buatKlienServer>>, path: string | null) {
  return path ? db.storage.from("toko").getPublicUrl(path).data.publicUrl : null;
}
function fotoProduk(db: Awaited<ReturnType<typeof buatKlienServer>>, path: string | null) {
  return path ? db.storage.from("produk").getPublicUrl(path).data.publicUrl : null;
}

// ---------------------------------------------------------------------------
// Katalog dengan filter (Jelajah, Cari toko UMKM, Cari produk toko)
// ---------------------------------------------------------------------------

// Titik pusat untuk jarak: GPS dari URL, lalu pin UMKM yang login (lewat RPC, tetap privat),
// lalu pin toko yang login. Tanpa pusat, filter radius dan urut terdekat tidak dipakai.
export async function pusatPencarian(f: FilterKatalog, peran: string | null | undefined, id?: string) {
  if (f.lat !== undefined && f.lng !== undefined) return { lat: f.lat, lng: f.lng, sumber: "gps" as const };
  const db = await buatKlienServer();
  if (peran === "umkm") {
    const { data } = await db.rpc("lokasi_cari_saya");
    const t = data?.[0];
    if (t) return { lat: t.lat, lng: t.lng, sumber: "profil" as const };
  }
  if (peran === "toko" && id) {
    const { data } = await db.from("toko").select("lokasi").eq("id", id).maybeSingle();
    const t = titikDariEwkb(data?.lokasi);
    if (t) return { ...t, sumber: "profil" as const };
  }
  return null;
}

export type Pusat = Awaited<ReturnType<typeof pusatPencarian>>;

export async function cariKatalogToko(f: FilterKatalog, pusat: Pusat, batas = UKURAN) {
  const db = await buatKlienServer();
  let kueri = db.from("toko")
    .select("id,nama,jenis,kelurahan,kota,lokasi,foto_depan_path,foto_paths,menerima_titipan,kategori_diterima,komisi_persen,terverifikasi_pada");
  if (f.q) kueri = kueri.or(`nama.ilike.%${f.q}%,kelurahan.ilike.%${f.q}%,kota.ilike.%${f.q}%`);
  if (f.kategori) kueri = kueri.contains("kategori_diterima", [f.kategori]);
  if (f.kota) kueri = kueri.ilike("kota", `%${f.kota}%`);
  if (f.jenis) kueri = kueri.eq("jenis", f.jenis);
  if (f.komisiMaks !== undefined) kueri = kueri.lte("komisi_persen", f.komisiMaks);
  if (f.verif) kueri = kueri.not("terverifikasi_pada", "is", null);
  if (f.menerima) kueri = kueri.eq("menerima_titipan", true);
  const { data, error } = await kueri.order("nama").limit(300);
  if (error) throw new Error("Daftar toko gagal dimuat.");

  const nilai = await penilaianToko(db, (data ?? []).map((t) => t.id));
  let toko = (data ?? []).map((t) => {
    const titik = titikDariEwkb(t.lokasi);
    const { lokasi: _l, ...sisa } = t;
    return {
      ...sisa,
      titik,
      jarakKm: pusat && titik ? jarakKm(pusat, titik) : null,
      fotoUrl: fotoToko(db, t.foto_depan_path ?? t.foto_paths?.[0] ?? null),
      nilai: nilai.get(t.id) ?? null,
    };
  });
  if (f.radius && pusat) toko = toko.filter((t) => t.jarakKm !== null && t.jarakKm <= f.radius!);
  if (f.rating) toko = toko.filter((t) => t.nilai?.cukup && (t.nilai.persenLaku ?? 0) >= f.rating!);

  const urut = f.urutToko === "relevan" && pusat ? "terdekat" : f.urutToko;
  toko.sort((a, b) => {
    if (urut === "terdekat" && a.jarakKm !== null && b.jarakKm !== null) return a.jarakKm - b.jarakKm;
    if (urut === "laku") return (b.nilai?.persenLaku ?? -1) - (a.nilai?.persenLaku ?? -1);
    if (urut === "komisi") return (a.komisi_persen ?? 99) - (b.komisi_persen ?? 99);
    // Relevan: menerima titipan, centang biru (hanya menaikkan urutan), data cukup, lalu % laku.
    return Number(b.menerima_titipan) - Number(a.menerima_titipan)
      || Number(!!b.terverifikasi_pada) - Number(!!a.terverifikasi_pada)
      || Number(!!b.nilai?.cukup) - Number(!!a.nilai?.cukup)
      || (b.nilai?.persenLaku ?? -1) - (a.nilai?.persenLaku ?? -1)
      || a.nama.localeCompare(b.nama);
  });
  return { total: toko.length, toko: toko.slice(0, batas) };
}

export type TokoKatalog = Awaited<ReturnType<typeof cariKatalogToko>>["toko"][number];

export async function cariKatalogProduk(f: FilterKatalog, opsi: { kategoriToko?: string[] } = {}, batas = UKURAN * 2) {
  const db = await buatKlienServer();
  let kueri = db.from("produk")
    .select("id,umkm_id,nama,kategori,satuan,foto_path,foto_paths,harga_jual,harga_setor_standar,masa_simpan_hari,dibuat_pada,umkm!inner(nama_usaha,kelurahan,kota,terverifikasi_pada)")
    .eq("aktif", true);
  if (f.q) kueri = kueri.ilike("nama", `%${f.q}%`);
  if (f.kategori) kueri = kueri.eq("kategori", f.kategori);
  else if (f.cocok && opsi.kategoriToko?.length) kueri = kueri.in("kategori", opsi.kategoriToko as never);
  if (f.kota) kueri = kueri.ilike("umkm.kota", `%${f.kota}%`);
  if (f.verif) kueri = kueri.not("umkm.terverifikasi_pada", "is", null);
  if (f.hargaMin !== undefined) kueri = kueri.gte("harga_jual", f.hargaMin);
  if (f.hargaMaks !== undefined) kueri = kueri.lte("harga_jual", f.hargaMaks);
  const { data, error } = await kueri.order("nama").limit(300);
  if (error) throw new Error("Daftar produk gagal dimuat.");

  const [nilai, label] = await Promise.all([penilaianProduk(db, (data ?? []).map((p) => p.id)), labelAktif()]);
  let produk = (data ?? []).map((p) => ({
    ...p,
    fotoUrl: fotoProduk(db, p.foto_path ?? p.foto_paths?.[0] ?? null),
    nilai: nilai.get(p.id) ?? null,
    merintis: label.has(p.umkm_id),
  }));
  if (f.merintis) produk = produk.filter((p) => p.merintis);
  if (f.rating) produk = produk.filter((p) => p.nilai?.cukup && (p.nilai.persenLaku ?? 0) >= f.rating!);

  produk.sort((a, b) => {
    if (f.urutProduk === "termurah") return a.harga_jual - b.harga_jual;
    if (f.urutProduk === "termahal") return b.harga_jual - a.harga_jual;
    if (f.urutProduk === "terbaru") return b.dibuat_pada.localeCompare(a.dibuat_pada);
    return Number(!!b.nilai?.cukup) - Number(!!a.nilai?.cukup)
      || (b.nilai?.persenLaku ?? -1) - (a.nilai?.persenLaku ?? -1)
      || Number(!!b.umkm.terverifikasi_pada) - Number(!!a.umkm.terverifikasi_pada)
      || a.nama.localeCompare(b.nama);
  });
  return { total: produk.length, produk: produk.slice(0, batas) };
}

export type ProdukKatalog = Awaited<ReturnType<typeof cariKatalogProduk>>["produk"][number];

// Daftar kota yang ada di katalog (untuk pilihan filter Kota).
export async function daftarKota() {
  const db = await buatKlienServer();
  const [{ data: t }, { data: u }] = await Promise.all([
    db.from("toko").select("kota").limit(500),
    db.from("umkm").select("kota").limit(500),
  ]);
  return [...new Set([...(t ?? []), ...(u ?? [])].map((x) => x.kota?.trim()).filter((k): k is string => !!k))].sort();
}

export async function detailJelajahToko(id: string) {
  if (!UUID.test(id)) return null;
  const db = await buatKlienServer();
  const { data: t } = await db.from("toko")
    .select("id,nama,jenis,deskripsi,alamat,keterangan_lokasi,kelurahan,kota,lokasi,foto_depan_path,foto_paths,menerima_titipan,kategori_diterima,kapasitas_rak,komisi_persen,hari_buka,jam_buka,tipe_pengunjung,lokasi_terverifikasi,terverifikasi_pada")
    .eq("id", id).maybeSingle();
  if (!t) return null;
  const nilai = (await penilaianToko(db, [id])).get(id) ?? null;
  const galeri = [t.foto_depan_path, ...(t.foto_paths ?? [])].filter((p): p is string => !!p).map((p) => fotoToko(db, p)!);
  return { toko: t, nilai, galeri, titik: titikDariEwkb(t.lokasi) };
}

export async function detailJelajahUmkm(id: string) {
  if (!UUID.test(id)) return null;
  const db = await buatKlienServer();
  const { data: u } = await db.from("umkm")
    .select("id,nama_usaha,deskripsi,kelurahan,kota,foto_path,terverifikasi_pada").eq("id", id).maybeSingle();
  if (!u) return null;
  const [{ data: produk }, label] = await Promise.all([
    db.from("produk").select("id,nama,kategori,deskripsi,satuan,foto_path,foto_paths,harga_jual,masa_simpan_hari,no_pirt,sertifikat_halal")
      .eq("umkm_id", id).eq("aktif", true).order("nama").limit(60),
    labelAktif(),
  ]);
  const nilai = await penilaianProduk(db, (produk ?? []).map((p) => p.id));
  return {
    umkm: u,
    merintis: label.has(id),
    produk: (produk ?? []).map((p) => ({ ...p, fotoUrl: fotoProduk(db, p.foto_path), galeri: (p.foto_paths ?? []).map((x) => fotoProduk(db, x)!), nilai: nilai.get(p.id) ?? null })),
  };
}
