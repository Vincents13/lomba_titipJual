import "server-only";
import { reputasiRingkas } from "@/server/reputasi/queries";
import { wajibPeran } from "@/server/auth/sesi";
import { buatKlienServer } from "@/server/supabase/server";
import { daftarProdukSaya } from "@/server/produk/queries";
import { radiusAwal, radiusValid } from "@/lib/cari/radius";

const KOLOM = "id,nama,jenis,alamat,keterangan_lokasi,kelurahan,kota,deskripsi,foto_depan_path,menerima_titipan,kategori_diterima,kapasitas_rak,komisi_persen,jam_buka,tipe_pengunjung,jadwal_setor,aturan_retur,lokasi_terverifikasi,terverifikasi_pada" as const;
export type FilterCari = { produk?: string; radius?: string; jenis?: string; jadwal?: string; pengunjung?: string; urut?: string };

export async function dataCari(filter: FilterCari) {
  await wajibPeran("umkm");
  const db = await buatKlienServer();
  const produk = (await daftarProdukSaya()).filter(p => p.aktif);
  const pilihan = produk.find(p => p.id === filter.produk) ?? produk[0];
  const radius = radiusValid(filter.radius, radiusAwal(pilihan?.masa_simpan_hari ?? 60));
  const { data: lokasi, error: galatLokasi } = await db.rpc("lokasi_cari_saya");
  if (galatLokasi) throw new Error("Lokasi usaha gagal dimuat.");
  const pusat = lokasi?.[0] ?? null;
  const { data: jarak, error: galatJarak } = await db.rpc("cari_toko_radius", { p_radius_km: radius });
  if (galatJarak) throw new Error("Pencarian toko gagal.");
  const titik = new Map((jarak ?? []).map(t => [t.id, t]));
  const { data, error } = titik.size ? await db.from("toko").select(KOLOM).in("id", [...titik.keys()]) : { data: [], error: null };
  if (error) throw new Error("Katalog toko gagal dimuat.");
  const rating = await reputasiRingkas("toko", (data ?? []).map(t => t.id));
  const semua = (data ?? []).flatMap(t => {
    const posisi = titik.get(t.id);
    return posisi ? [{ ...t, ...posisi, reputasi: rating.get(t.id) ?? null, fotoUrl: t.foto_depan_path ? db.storage.from("toko").getPublicUrl(t.foto_depan_path).data.publicUrl : null }] : [];
  });
  const pengunjung = [...new Set(semua.flatMap(t => t.tipe_pengunjung))].sort();
  const toko = semua.filter(t => (!filter.jenis || t.jenis === filter.jenis) && (!filter.jadwal || t.jadwal_setor === filter.jadwal) && (!filter.pengunjung || t.tipe_pengunjung.includes(filter.pengunjung)));
  toko.sort((a,b) => (filter.urut === "reputasi" ? (b.reputasi ?? -1) - (a.reputasi ?? -1) : 0) || a.jarak_m-b.jarak_m);
  return { produk, pilihan, radius, pusat, toko, pengunjung };
}
export type TokoCari = Awaited<ReturnType<typeof dataCari>>["toko"][number];

export async function detailToko(id: string, filter: FilterCari) {
  await wajibPeran("umkm");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null;
  const db = await buatKlienServer();
  const { data: toko, error } = await db.from("toko").select(KOLOM).eq("id", id).maybeSingle();
  if (error) throw new Error("Detail toko gagal dimuat.");
  if (!toko) return null;
  const produk = (await daftarProdukSaya()).filter(p => p.aktif);
  const pilihan = produk.find(p => p.id === filter.produk) ?? produk[0];
  const radius = radiusValid(filter.radius, radiusAwal(pilihan?.masa_simpan_hari ?? 60));
  const { data: jarak, error: galat } = await db.rpc("cari_toko_radius", { p_radius_km: radius });
  if (galat) throw new Error("Jarak toko gagal dimuat.");
  return { toko, pilihan, radius, reputasi: (await reputasiRingkas("toko", [id])).get(id) ?? null, jarak: jarak?.find(t => t.id === id)?.jarak_m ?? null,
    fotoUrl: toko.foto_depan_path ? db.storage.from("toko").getPublicUrl(toko.foto_depan_path).data.publicUrl : null };
}
