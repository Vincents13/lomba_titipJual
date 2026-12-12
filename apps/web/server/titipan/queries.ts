import "server-only";
import { keTanggalWib, type ItemPengantaran } from "@/lib/nota";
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

// ---------------------------------------------------------------------------
// Titipan di rak (toko)
// ---------------------------------------------------------------------------

export type TitipanRakToko = {
  kemitraanId: string;
  namaUmkm: string;
  produkId: string;
  namaProduk: string;
  satuan: string;
  // Jumlah sisa item surat titip: hitungan terakhir yang dikonfirmasi, ditambah antaran sesudahnya.
  sisa: number;
  kedaluwarsaTerdekat: string;
};

// Halaman Titipan di rak toko: item surat titip dengan sisa > 0 dari kemitraan aktif milik
// toko ini, dikelompokkan per kemitraan + produk, kedaluwarsa terdekat dulu.
export async function ambilTitipanToko(): Promise<{ hariIni: string; titipan: TitipanRakToko[]; jumlahMitra: number }> {
  const pengguna = await wajibPeran("toko");
  const db = await buatKlienServer();
  const [mitra, item] = await Promise.all([
    semua((a, b) =>
      db
        .from("kemitraan")
        .select("id, umkm:umkm!kemitraan_umkm_id_fkey(nama_usaha)")
        .eq("toko_id", pengguna.id)
        .eq("status", "aktif")
        .order("id")
        .range(a, b),
    ),
    semua((a, b) =>
      db
        .from("surat_titip_item")
        .select(
          "produk_id, sisa, kedaluwarsa, produk:produk!surat_titip_item_produk_id_fkey(nama, satuan), surat:surat_titip!surat_titip_item_surat_titip_id_fkey(kemitraan_id)",
        )
        .gt("sisa", 0)
        .order("id")
        .range(a, b),
    ),
  ]);

  const namaUmkm = new Map(mitra.map((m) => [m.id, m.umkm?.nama_usaha ?? "UMKM"]));
  const grup = new Map<string, TitipanRakToko>();
  for (const i of item) {
    const kemitraanId = i.surat?.kemitraan_id;
    const nama = kemitraanId ? namaUmkm.get(kemitraanId) : undefined;
    // Item dari kemitraan yang tidak aktif atau bukan milik toko ini dilewati.
    if (!kemitraanId || nama === undefined) continue;
    const kunci = `${kemitraanId}:${i.produk_id}`;
    const ada = grup.get(kunci);
    if (ada) {
      ada.sisa += i.sisa;
      if (i.kedaluwarsa < ada.kedaluwarsaTerdekat) ada.kedaluwarsaTerdekat = i.kedaluwarsa;
    } else {
      grup.set(kunci, {
        kemitraanId,
        namaUmkm: nama,
        produkId: i.produk_id,
        namaProduk: i.produk?.nama ?? "Produk titipan",
        satuan: i.produk?.satuan ?? "unit",
        sisa: i.sisa,
        kedaluwarsaTerdekat: i.kedaluwarsa,
      });
    }
  }

  const titipan = [...grup.values()].sort(
    (x, y) =>
      x.kedaluwarsaTerdekat.localeCompare(y.kedaluwarsaTerdekat) ||
      x.namaUmkm.localeCompare(y.namaUmkm, "id") ||
      x.namaProduk.localeCompare(y.namaProduk, "id"),
  );
  return {
    hariIni: keTanggalWib(new Date()),
    titipan,
    jumlahMitra: new Set(titipan.map((t) => t.kemitraanId)).size,
  };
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

export type ProdukHitung = {
  id: string;
  nama: string;
  satuan: string;
  // Item pengantaran produk ini yang masih punya barang di rak (sisa terkonfirmasi terakhir).
  item: ItemPengantaran[];
};

export type FormHitung = {
  kemitraanId: string;
  namaToko: string;
  notaTerbuka: NotaTerbuka | null;
  produk: ProdukHitung[];
};

// Barang di rak satu kemitraan per produk: item surat titip dengan sisa > 0. Dipakai halaman
// Hitung sisa dan, saat dikirim, oleh kirimHitungSisa untuk menolak hitungan dari halaman basi.
async function produkDiRak(kemitraanId: string): Promise<ProdukHitung[]> {
  const db = await buatKlienServer();
  const item = await semua((a, b) =>
    db
      .from("surat_titip_item")
      .select(
        "id, produk_id, sisa, harga_jual, harga_setor, produk:produk!surat_titip_item_produk_id_fkey(nama, satuan), surat:surat_titip!surat_titip_item_surat_titip_id_fkey!inner(kemitraan_id, diantar_pada)",
      )
      .eq("surat.kemitraan_id", kemitraanId)
      .gt("sisa", 0)
      .order("id")
      .range(a, b),
  );

  const perProduk = new Map<string, ProdukHitung>();
  for (const i of item) {
    if (!i.surat || i.surat.kemitraan_id !== kemitraanId) continue;
    let p = perProduk.get(i.produk_id);
    if (!p) {
      p = { id: i.produk_id, nama: i.produk?.nama ?? "Produk titipan", satuan: i.produk?.satuan ?? "unit", item: [] };
      perProduk.set(i.produk_id, p);
    }
    p.item.push({
      id: i.id,
      produkId: i.produk_id,
      diantarPada: i.surat.diantar_pada,
      sisaAwal: i.sisa,
      hargaJual: i.harga_jual,
      hargaSetor: i.harga_setor,
    });
  }
  return [...perProduk.values()].sort((x, y) => x.nama.localeCompare(y.nama, "id"));
}

// Total barang di rak per produk (produkId → jumlah) saat ini.
export async function totalDiRakPerProduk(kemitraanId: string): Promise<Map<string, number>> {
  const produk = await produkDiRak(kemitraanId);
  return new Map(produk.map((p) => [p.id, p.item.reduce((jumlah, i) => jumlah + i.sisaAwal, 0)]));
}

// Halaman Hitung sisa satu kemitraan. null bila kemitraan bukan milik UMKM ini atau tidak aktif.
export async function ambilFormHitung(kemitraanId: string): Promise<FormHitung | null> {
  const pengguna = await wajibPeran("umkm");
  const db = await buatKlienServer();

  const { data: m, error } = await db
    .from("kemitraan")
    .select("id, umkm_id, status, toko:toko!kemitraan_toko_id_fkey(nama), mandiri:toko_mandiri!kemitraan_toko_mandiri_id_fkey(nama)")
    .eq("id", kemitraanId)
    .maybeSingle();
  if (error) throw new Error("Data titipan gagal dimuat.");
  if (!m || m.umkm_id !== pengguna.id || m.status !== "aktif") return null;

  const [produk, nota] = await Promise.all([
    produkDiRak(kemitraanId),
    db
      .from("nota")
      .select("id, nomor, status")
      .eq("kemitraan_id", kemitraanId)
      .in("status", ["menunggu_konfirmasi", "disanggah"])
      .order("dihitung_pada", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  if (nota.error) throw new Error("Data nota gagal dimuat.");

  const n = nota.data;
  return {
    kemitraanId,
    namaToko: m.toko?.nama ?? m.mandiri?.nama ?? "Toko",
    notaTerbuka:
      n && (n.status === "menunggu_konfirmasi" || n.status === "disanggah")
        ? { id: n.id, nomor: n.nomor, status: n.status }
        : null,
    produk,
  };
}
