import "server-only";
import { keTanggalWib } from "@/lib/nota";
import { wajibPeran } from "@/server/auth/sesi";
import { buatKlienServer } from "@/server/supabase/server";

// Ambil seluruh baris yang diizinkan RLS, bukan hanya 1000 baris pertama.
async function semua<T>(
  ambil: (awal: number, akhir: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const hasil: T[] = [];
  const ukuran = 500;
  for (let awal = 0; ; awal += ukuran) {
    const { data, error } = await ambil(awal, awal + ukuran - 1);
    if (error || !data) throw new Error("Data titipan gagal dimuat.");
    hasil.push(...data);
    if (data.length < ukuran) return hasil;
  }
}

type MitraAktif = { id: string; nama: string; mandiri: boolean };

// Kemitraan aktif milik UMKM, dengan toko terdaftar maupun toko mandiri, urut nama toko.
async function mitraAktif(umkmId: string): Promise<MitraAktif[]> {
  const db = await buatKlienServer();
  const baris = await semua((a, b) =>
    db
      .from("kemitraan")
      .select("id, toko:toko!kemitraan_toko_id_fkey(nama), mandiri:toko_mandiri!kemitraan_toko_mandiri_id_fkey(nama)")
      .eq("umkm_id", umkmId)
      .eq("status", "aktif")
      .order("id")
      .range(a, b),
  );
  return baris
    .map((m) => ({ id: m.id, nama: m.toko?.nama ?? m.mandiri?.nama ?? "Toko", mandiri: m.mandiri !== null }))
    .sort((x, y) => x.nama.localeCompare(y.nama, "id"));
}

export type ProdukDiRak = { produkId: string; nama: string; satuan: string; jumlah: number };
export type NotaTerbuka = { id: string; nomor: string; status: "menunggu_konfirmasi" | "disanggah" };

export type TitipanToko = {
  kemitraanId: string;
  nama: string;
  mandiri: boolean;
  totalDiRak: number;
  // Satuan bersama bila semua produk di rak memakai satuan yang sama, selain itu "unit".
  satuan: string;
  produk: ProdukDiRak[];
  kedaluwarsaTerdekat: string | null;
  nota: NotaTerbuka[];
};

// Halaman Titipan: barang di rak per toko (item surat titip dengan sisa > 0) dan nota yang
// masih menunggu konfirmasi atau disanggah.
export async function ambilTitipanUmkm(): Promise<{ hariIni: string; toko: TitipanToko[] }> {
  const pengguna = await wajibPeran("umkm");
  const db = await buatKlienServer();
  const [mitra, item, nota] = await Promise.all([
    mitraAktif(pengguna.id),
    semua((a, b) =>
      db
        .from("surat_titip_item")
        .select(
          "id, produk_id, sisa, kedaluwarsa, produk:produk!surat_titip_item_produk_id_fkey(nama, satuan), surat:surat_titip!surat_titip_item_surat_titip_id_fkey(kemitraan_id)",
        )
        .gt("sisa", 0)
        .order("id")
        .range(a, b),
    ),
    semua((a, b) =>
      db
        .from("nota")
        .select("id, nomor, kemitraan_id, status")
        .neq("status", "lunas")
        .order("id")
        .range(a, b),
    ),
  ]);

  const toko = mitra.map((m) => {
    const milik = item.filter((i) => i.surat?.kemitraan_id === m.id);
    const perProduk = new Map<string, ProdukDiRak>();
    for (const i of milik) {
      const ada = perProduk.get(i.produk_id);
      if (ada) ada.jumlah += i.sisa;
      else
        perProduk.set(i.produk_id, {
          produkId: i.produk_id,
          nama: i.produk?.nama ?? "Produk titipan",
          satuan: i.produk?.satuan ?? "unit",
          jumlah: i.sisa,
        });
    }
    const produk = [...perProduk.values()].sort((x, y) => x.nama.localeCompare(y.nama, "id"));
    const satuanUnik = new Set(produk.map((p) => p.satuan));
    const kedaluwarsa = milik.map((i) => i.kedaluwarsa).sort();
    return {
      kemitraanId: m.id,
      nama: m.nama,
      mandiri: m.mandiri,
      totalDiRak: produk.reduce((jumlah, p) => jumlah + p.jumlah, 0),
      satuan: satuanUnik.size === 1 ? [...satuanUnik][0] : "unit",
      produk,
      kedaluwarsaTerdekat: kedaluwarsa[0] ?? null,
      nota: nota
        .filter((n) => n.kemitraan_id === m.id)
        .flatMap((n): NotaTerbuka[] =>
          n.status === "menunggu_konfirmasi" || n.status === "disanggah"
            ? [{ id: n.id, nomor: n.nomor, status: n.status }]
            : [],
        ),
    };
  });

  return { hariIni: keTanggalWib(new Date()), toko };
}

export type ProdukKontrak = {
  id: string;
  nama: string;
  satuan: string;
  masaSimpanHari: number;
  hargaSetor: number;
  aktif: boolean;
};

export type MitraAntar = { id: string; nama: string; produk: ProdukKontrak[] };

// Form Antar barang: toko tujuan beserta produk di kesepakatan yang berlaku (harga setor
// dari versi itu). Produk nonaktif ikut dikirim agar form bisa menjelaskan kenapa kosong.
export async function ambilFormAntar(): Promise<{ hariIni: string; mitra: MitraAntar[] }> {
  const pengguna = await wajibPeran("umkm");
  const db = await buatKlienServer();
  const mitra = await mitraAktif(pengguna.id);

  const kontrak = await Promise.all(
    mitra.map(async (m) => {
      const { data, error } = await db.rpc("kontrak_berlaku", { p_kemitraan_id: m.id }).maybeSingle();
      if (error) throw new Error("Kesepakatan toko gagal dimuat.");
      return { kemitraanId: m.id, kontrakId: data?.id ?? null };
    }),
  );
  const kontrakIds = kontrak.flatMap((k) => (k.kontrakId ? [k.kontrakId] : []));

  const item =
    kontrakIds.length === 0
      ? []
      : await semua((a, b) =>
          db
            .from("kontrak_item")
            .select(
              "kontrak_id, produk_id, harga_setor, produk:produk!kontrak_item_produk_id_fkey(nama, satuan, masa_simpan_hari, aktif)",
            )
            .in("kontrak_id", kontrakIds)
            .order("produk_id")
            .range(a, b),
        );

  return {
    hariIni: keTanggalWib(new Date()),
    mitra: mitra.map((m) => {
      const kontrakId = kontrak.find((k) => k.kemitraanId === m.id)?.kontrakId;
      const produk = item
        .filter((i) => i.kontrak_id === kontrakId && i.produk !== null)
        .map((i) => ({
          id: i.produk_id,
          nama: i.produk?.nama ?? "Produk",
          satuan: i.produk?.satuan ?? "unit",
          masaSimpanHari: i.produk?.masa_simpan_hari ?? 0,
          hargaSetor: i.harga_setor,
          aktif: i.produk?.aktif ?? false,
        }))
        .sort((x, y) => x.nama.localeCompare(y.nama, "id"));
      return { id: m.id, nama: m.nama, produk };
    }),
  };
}
