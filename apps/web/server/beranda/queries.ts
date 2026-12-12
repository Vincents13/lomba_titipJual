import "server-only";
import { wajibPeran } from "@/server/auth/sesi";
import { buatKlienServer } from "@/server/supabase/server";
import { ajakanMenungguUmkm } from "@/server/kemitraan/ajakan";
import { kemitraanPerluTanggapan } from "@/server/kemitraan/tanggapan";

// Ambil seluruh baris yang diizinkan RLS, bukan hanya 1000 baris pertama.
async function semua<T>(ambil: (awal: number, akhir: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const hasil: T[] = [];
  const ukuran = 500;
  for (let awal = 0; ; awal += ukuran) {
    const { data, error } = await ambil(awal, awal + ukuran - 1);
    if (error || !data) throw new Error("Data beranda gagal dimuat.");
    hasil.push(...data);
    if (data.length < ukuran) return hasil;
  }
}

export async function ambilBeranda(peran: "umkm" | "toko") {
  const pengguna = await wajibPeran(peran);
  const db = await buatKlienServer();
  const [mitra, surat, item, nota, kabar, profilToko, produk, ajakan, perluTanggapan] = await Promise.all([
    semua((a, b) => db.from("kemitraan").select("id, status, umkm:umkm!kemitraan_umkm_id_fkey(nama_usaha), toko:toko!kemitraan_toko_id_fkey(nama), mandiri:toko_mandiri!kemitraan_toko_mandiri_id_fkey(nama)").eq(peran === "umkm" ? "umkm_id" : "toko_id", pengguna.id).order("id").range(a, b)),
    semua((a, b) => db.from("surat_titip").select("id, kemitraan_id").order("id").range(a, b)),
    semua((a, b) => db.from("surat_titip_item").select("id, surat_titip_id, sisa, kedaluwarsa, produk:produk!surat_titip_item_produk_id_fkey(nama, satuan)").gt("sisa", 0).order("id").range(a, b)),
    semua((a, b) => db.from("nota").select("id, nomor, kemitraan_id, status, total_tagihan, jatuh_tempo, dikonfirmasi_pada").neq("status", "lunas").order("id").range(a, b)),
    db.from("notifikasi").select("id", { count: "exact", head: true }).eq("penerima_id", pengguna.id).is("dibaca_pada", null),
    peran === "toko" ? db.from("toko").select("menerima_titipan").eq("id", pengguna.id).single() : Promise.resolve(null),
    peran === "umkm" ? db.from("produk").select("id", { count: "exact", head: true }).eq("umkm_id", pengguna.id).eq("aktif", true) : Promise.resolve(null),
    peran === "umkm" ? ajakanMenungguUmkm(pengguna.id) : Promise.resolve([]),
    kemitraanPerluTanggapan(pengguna.id, peran),
  ]);
  if (kabar.error || profilToko?.error || produk?.error) throw new Error("Ringkasan beranda gagal dimuat.");
  const mitraMap = new Map(mitra.map(m => [m.id, m]));
  const suratMap = new Map(surat.map(s => [s.id, s.kemitraan_id]));
  function namaMitra(id: string) {
    const m = mitraMap.get(id);
    return (peran === "umkm" ? m?.toko?.nama ?? m?.mandiri?.nama : m?.umkm?.nama_usaha) ?? "Mitra";
  }
  const stok = item.flatMap(i => {
    const id = suratMap.get(i.surat_titip_id);
    if (!id || !mitraMap.has(id)) return [];
    return [{ ...i, kemitraanId: id, mitra: namaMitra(id), nama: i.produk?.nama ?? "Produk titipan", satuan: i.produk?.satuan ?? "unit" }];
  });
  const notaSaya = nota.filter(n => mitraMap.has(n.kemitraan_id)).map(n => ({ ...n, mitra: namaMitra(n.kemitraan_id) }));
  const tagihan = notaSaya.filter(n => n.dikonfirmasi_pada !== null && ["belum_dibayar", "dibayar_menurut_toko", "bermasalah"].includes(n.status));
  return {
    nama: pengguna.nama,
    stok,
    nota: notaSaya,
    total: tagihan.reduce((jumlah, n) => jumlah + n.total_tagihan, 0),
    jumlahMitraTagihan: new Set(tagihan.map(n => n.kemitraan_id)).size,
    pengajuan: mitra.filter(m => m.status === "diajukan").map(m => ({ id: m.id, nama: namaMitra(m.id) })),
    aktif: mitra.filter(m => m.status === "aktif").length,
    belumDibaca: kabar.count ?? 0,
    menerima: profilToko?.data?.menerima_titipan ?? false,
    produkAktif: produk?.count ?? 0,
    ajakan,
    perluTanggapan,
  };
}
