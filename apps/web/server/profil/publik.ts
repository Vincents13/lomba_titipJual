import "server-only";
import { buatKlienServer } from "@/server/supabase/server";
import { labelAktif, reputasiRingkas } from "@/server/reputasi/queries";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const UKURAN_KATALOG_PUBLIK = 24;

// Klien publik/bersesi biasa, tanpa service role. Hanya kolom katalog publik.
export async function profilPublikUmkm(id: string, halaman: number) {
  if (!uuid.test(id)) return null;
  const db = await buatKlienServer();
  const { data: profil, error } = await db.from("umkm")
    .select("id,nama_usaha,deskripsi,kelurahan,kota,terverifikasi_pada").eq("id", id).maybeSingle();
  if (error) throw new Error("Profil publik UMKM gagal dimuat.");
  if (!profil) return null;
  const awal = (halaman - 1) * UKURAN_KATALOG_PUBLIK;
  const [katalog, label, rating] = await Promise.all([
    db.from("produk").select("id,nama,kategori,deskripsi,satuan,foto_path,harga_jual,harga_setor_standar,masa_simpan_hari,no_pirt,sertifikat_halal", { count: "exact" })
      .eq("umkm_id", id).eq("aktif", true).order("nama").order("id").range(awal, awal + UKURAN_KATALOG_PUBLIK - 1),
    labelAktif(), reputasiRingkas("umkm", [id]),
  ]);
  if (katalog.error) throw new Error("Katalog publik gagal dimuat.");
  return { profil, merintis: label.has(id), reputasi: rating.get(id) ?? null, total: katalog.count ?? 0,
    produk: (katalog.data ?? []).map(p => ({ ...p, fotoUrl: p.foto_path ? db.storage.from("produk").getPublicUrl(p.foto_path).data.publicUrl : null })) };
}

export async function profilPublikToko(id: string) {
  if (!uuid.test(id)) return null;
  const db = await buatKlienServer();
  const { data: profil, error } = await db.from("toko")
    .select("id,nama,jenis,deskripsi,alamat,keterangan_lokasi,kelurahan,kota,foto_depan_path,menerima_titipan,kategori_diterima,kapasitas_rak,komisi_persen,jam_buka,tipe_pengunjung,jadwal_setor,aturan_retur,lokasi_terverifikasi,terverifikasi_pada")
    .eq("id", id).maybeSingle();
  if (error) throw new Error("Profil publik toko gagal dimuat.");
  if (!profil) return null;
  const rating = await reputasiRingkas("toko", [id]);
  return { profil, reputasi: rating.get(id) ?? null, fotoUrl: profil.foto_depan_path ? db.storage.from("toko").getPublicUrl(profil.foto_depan_path).data.publicUrl : null };
}
