import "server-only";
import { labelAktif, reputasiRingkas } from "@/server/reputasi/queries";
import { wajibPeran } from "@/server/auth/sesi";
import { buatKlienServer } from "@/server/supabase/server";
import { KATEGORI_PRODUK, type KategoriProduk } from "@/lib/profil/pilihan";

export type FilterKatalog = { q?: string; kategori?: string; cocok?: string; halaman?: string; merintis?: string };
const UKURAN_HALAMAN = 12;

export async function cariProdukUmkm(filter: FilterKatalog) {
  const pengguna = await wajibPeran("toko");
  const db = await buatKlienServer();
  const { data: toko, error: galatToko } = await db.from("toko")
    .select("kategori_diterima").eq("id", pengguna.id).single();
  if (galatToko || !toko) throw new Error("Profil toko gagal dimuat.");
  const q = (filter.q ?? "").trim().slice(0, 80);
  const kategori = KATEGORI_PRODUK.find(k => k === filter.kategori);
  const cocok = filter.cocok === "1";
  const halaman = Math.max(1, Math.min(10000, Math.floor(Number(filter.halaman) || 1)));
  const kategoriToko: KategoriProduk[] = toko.kategori_diterima;
  const merintis = filter.merintis === "1";
  const label = await labelAktif();
  const dasar = { q, kategori, cocok, halaman, kategoriToko, merintis, ukuran: UKURAN_HALAMAN };
  if (merintis && !label.size) return { ...dasar, produk: [], total: 0 };
  if (cocok && (!kategoriToko.length || (kategori && !kategoriToko.includes(kategori)))) {
    return { ...dasar, produk: [], total: 0 };
  }
  // Hanya kolom katalog publik; tidak mengakses produk_biaya atau umkm_privat.
  let kueri = db.from("produk").select(
    "id,umkm_id,nama,kategori,deskripsi,satuan,foto_path,harga_jual,harga_setor_standar,masa_simpan_hari,no_pirt,sertifikat_halal,umkm!inner(nama_usaha,kelurahan,kota,terverifikasi_pada)",
    { count: "exact" },
  ).eq("aktif", true);
  if (merintis) kueri = kueri.in("umkm_id", [...label.keys()]);
  if (q) kueri = kueri.ilike("nama", `%${q.replace(/[\\%_*]/g, "\\$&")}%`);
  if (kategori) kueri = kueri.eq("kategori", kategori);
  if (cocok) kueri = kueri.in("kategori", kategoriToko);
  const awal = (halaman - 1) * UKURAN_HALAMAN;
  const { data, count, error } = await kueri.order("nama").order("id").range(awal, awal + UKURAN_HALAMAN - 1);
  if (error) throw new Error("Katalog produk gagal dimuat.");
  const rating = await reputasiRingkas("umkm", [...new Set((data ?? []).map(p => p.umkm_id))]);
  return { ...dasar, total: count ?? 0, produk: (data ?? []).map(p => ({
    ...p, merintis: label.has(p.umkm_id), reputasi: rating.get(p.umkm_id) ?? null, cocok: kategoriToko.includes(p.kategori),
    fotoUrl: p.foto_path ? db.storage.from("produk").getPublicUrl(p.foto_path).data.publicUrl : null,
  })) };
}
