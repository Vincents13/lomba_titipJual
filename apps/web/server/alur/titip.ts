import "server-only";
import { notFound } from "next/navigation";
import { wajibPeran } from "@/server/auth/sesi";
import { buatKlienServer } from "@/server/supabase/server";
import { hariIniWib } from "@/server/alur/umum";

export type ProdukTitip = {
  id: string;
  nama: string;
  satuan: string;
  hargaJual: number;
  hargaSetor: number;
  masaSimpan: number;
  fotoUrl: string | null;
  jumlahAwal: number;
};

// Syarat yang berlaku untuk satu pengantaran: komisi dan hari buka dari toko; lama titip dan jadwal
// bayar dari kesepakatan kemitraan yang dipilih UMKM saat titip pertama (keputusan pemilik 15 Des 2026).
export type SyaratToko = {
  komisi: number;
  lamaTitip: number | null;
  hariBuka: number[] | null;
  jadwalBayar: string;
  hariBayar: number | null;
};

type Db = Awaited<ReturnType<typeof buatKlienServer>>;

// Jadwal bayar kemitraan dari kontrak terbaru (berlaku atau yang menunggu jawaban toko).
export async function jadwalKemitraan(db: Db, kemitraanId: string) {
  const { data } = await db.from("kontrak").select("jenis_jatuh_tempo,jatuh_tempo_hari")
    .eq("kemitraan_id", kemitraanId).order("versi", { ascending: false }).limit(1).maybeSingle();
  return data?.jenis_jatuh_tempo === "mingguan"
    ? { jadwalBayar: "mingguan", hariBayar: data.jatuh_tempo_hari }
    : { jadwalBayar: "tiap_kunjungan", hariBayar: null };
}

// Data form titip ke toko terdaftar: syarat toko, produk aktif milik UMKM, dan status hubungan.
export async function ambilFormTitip(tokoId: string) {
  const pengguna = await wajibPeran("umkm");
  const db = await buatKlienServer();

  const { data: toko } = await db
    .from("toko")
    .select("id,nama,kota,kelurahan,komisi_persen,hari_buka,menerima_titipan,kategori_diterima")
    .eq("id", tokoId)
    .maybeSingle();
  if (!toko) notFound();

  const [{ data: produk }, { data: hubungan }] = await Promise.all([
    db.from("produk")
      .select("id,nama,satuan,harga_jual,harga_setor_standar,masa_simpan_hari,foto_path,kategori")
      .eq("umkm_id", pengguna.id).eq("aktif", true).order("nama"),
    db.from("kemitraan").select("id,status,lama_titip_hari").eq("umkm_id", pengguna.id).eq("toko_id", tokoId)
      .in("status", ["diajukan", "aktif"]).maybeSingle(),
  ]);

  // Jumlah terakhir ke toko ini menjadi isian awal. Harga selalu dari Produk saya.
  const terakhir = new Map<string, { jumlah: number }>();
  let adaDiRak = false;
  if (hubungan) {
    const { data: item } = await db
      .from("surat_titip_item")
      .select("produk_id,jumlah,sisa,surat_titip!inner(kemitraan_id,diantar_pada)")
      .eq("surat_titip.kemitraan_id", hubungan.id)
      .limit(300);
    const urut = [...(item ?? [])].sort((a, b) => b.surat_titip.diantar_pada.localeCompare(a.surat_titip.diantar_pada));
    for (const i of urut) {
      if (!terakhir.has(i.produk_id)) terakhir.set(i.produk_id, { jumlah: i.jumlah });
    }
    adaDiRak = (item ?? []).some((i) => i.sisa > 0);
  }

  const komisi = toko.komisi_persen ?? 0;
  const jadwal = hubungan ? await jadwalKemitraan(db, hubungan.id) : { jadwalBayar: "tiap_kunjungan", hariBayar: null };
  const daftar: ProdukTitip[] = (produk ?? []).map((p) => {
    return {
      id: p.id,
      nama: p.nama,
      satuan: p.satuan,
      hargaJual: p.harga_jual,
      hargaSetor: p.harga_setor_standar,
      masaSimpan: p.masa_simpan_hari,
      fotoUrl: p.foto_path ? db.storage.from("produk").getPublicUrl(p.foto_path).data.publicUrl : null,
      jumlahAwal: terakhir.get(p.id)?.jumlah ?? 0,
    };
  });

  return {
    toko: {
      id: toko.id,
      nama: toko.nama,
      wilayah: [toko.kelurahan, toko.kota].filter(Boolean).join(", "),
      menerima: toko.menerima_titipan,
      kategori: toko.kategori_diterima as string[],
    },
    syarat: {
      komisi,
      lamaTitip: hubungan?.lama_titip_hari ?? null,
      hariBuka: toko.hari_buka,
      ...jadwal,
    } satisfies SyaratToko,
    hubungan: hubungan ? { id: hubungan.id, status: hubungan.status, adaDiRak } : null,
    produk: daftar,
    hariIni: hariIniWib(),
  };
}

// Barang di rak per produk untuk kunjungan. Item diurutkan dari pengantaran tertua.
export type ItemRak = { id: string; sisa: number; hargaSetor: number; diantarPada: string; ambil: string };
export type ProdukRak = {
  produkId: string;
  nama: string;
  satuan: string;
  diantar: number;
  ambil: string;
  // Barang yang masa titipnya habis hari ini atau sebelumnya: produk wajib dihitung dan barang ini
  // wajib dibawa pulang (keputusan 16 Des).
  habis: number;
  // Produk masih ada di nota yang belum dikonfirmasi/disanggah: belum bisa dihitung lagi.
  tertunda: { notaId: string; nomor: string; status: string } | null;
  item: ItemRak[];
};

// Data form kunjungan: barang di rak, isian isi ulang, dan larangan kunjungan berurutan.
export async function ambilFormKunjungan(kemitraanId: string) {
  const pengguna = await wajibPeran("umkm");
  const db = await buatKlienServer();

  const { data: m } = await db
    .from("kemitraan")
    .select("id,status,umkm_id,toko_id,toko_mandiri_id,lama_titip_hari,toko(nama,komisi_persen,hari_buka),toko_mandiri(nama)")
    .eq("id", kemitraanId)
    .maybeSingle();
  if (!m || m.umkm_id !== pengguna.id) notFound();

  const namaToko = m.toko?.nama ?? m.toko_mandiri?.nama ?? "Toko";
  const mandiri = m.toko_mandiri_id !== null;

  const [{ data: item }, { data: terbuka }, { data: produk }] = await Promise.all([
    db.from("surat_titip_item")
      .select("id,produk_id,sisa,jumlah,harga_setor,kedaluwarsa,produk(nama,satuan),surat_titip!inner(kemitraan_id,diantar_pada)")
      .eq("surat_titip.kemitraan_id", m.id)
      .gt("sisa", 0),
    db.from("nota").select("id,nomor,status,versi_berlaku,nota_versi(versi,nota_input(produk_id))").eq("kemitraan_id", m.id)
      .in("status", ["menunggu_konfirmasi", "disanggah"]).order("dihitung_pada"),
    db.from("produk").select("id,nama,satuan,harga_jual,harga_setor_standar,masa_simpan_hari")
      .eq("umkm_id", pengguna.id).eq("aktif", true).order("nama"),
  ]);

  // Nota yang belum selesai hanya mengunci produk di versinya (keputusan 16 Des).
  const hariIni = hariIniWib();
  const tertunda = new Map<string, NonNullable<ProdukRak["tertunda"]>>();
  for (const n of terbuka ?? []) {
    const versi = n.nota_versi.find((v) => v.versi === n.versi_berlaku);
    for (const ni of versi?.nota_input ?? []) {
      if (!tertunda.has(ni.produk_id)) tertunda.set(ni.produk_id, { notaId: n.id, nomor: n.nomor, status: n.status });
    }
  }

  const peta = new Map<string, ProdukRak>();
  for (const i of item ?? []) {
    const p = peta.get(i.produk_id) ?? {
      produkId: i.produk_id,
      nama: i.produk?.nama ?? "Produk",
      satuan: i.produk?.satuan ?? "bungkus",
      diantar: 0,
      ambil: i.kedaluwarsa,
      habis: 0,
      tertunda: tertunda.get(i.produk_id) ?? null,
      item: [],
    };
    p.diantar += i.sisa;
    if (i.kedaluwarsa <= hariIni) p.habis += i.sisa;
    if (i.kedaluwarsa < p.ambil) p.ambil = i.kedaluwarsa;
    p.item.push({
      id: i.id, sisa: i.sisa, hargaSetor: i.harga_setor,
      diantarPada: i.surat_titip.diantar_pada, ambil: i.kedaluwarsa,
    });
    peta.set(i.produk_id, p);
  }
  const rak = [...peta.values()].sort((a, b) => a.nama.localeCompare(b.nama));
  for (const p of rak) {
    p.item.sort((a, b) => a.diantarPada.localeCompare(b.diantarPada) || a.id.localeCompare(b.id));
  }

  // Isi ulang: jumlah awal sama dengan pengantaran terakhir; harga dari Produk saya.
  const { data: lalu } = await db
    .from("surat_titip_item")
    .select("produk_id,jumlah,surat_titip!inner(kemitraan_id,diantar_pada)")
    .eq("surat_titip.kemitraan_id", m.id)
    .limit(300);
  const terakhir = new Map<string, { jumlah: number }>();
  const urutLalu = [...(lalu ?? [])].sort((a, b) => b.surat_titip.diantar_pada.localeCompare(a.surat_titip.diantar_pada));
  for (const i of urutLalu) {
    if (!terakhir.has(i.produk_id)) terakhir.set(i.produk_id, { jumlah: i.jumlah });
  }

  const komisi = m.toko?.komisi_persen ?? 0;
  const isiUlang: ProdukTitip[] = (produk ?? []).map((p) => {
    return {
      id: p.id,
      nama: p.nama,
      satuan: p.satuan,
      hargaJual: p.harga_jual,
      hargaSetor: p.harga_setor_standar,
      masaSimpan: p.masa_simpan_hari,
      fotoUrl: null,
      jumlahAwal: terakhir.get(p.id)?.jumlah ?? 0,
    };
  });

  return {
    kemitraan: { id: m.id, status: m.status, mandiri, tokoMandiriId: m.toko_mandiri_id, tokoId: m.toko_id },
    namaToko,
    rak,
    // Semua produk di rak masih menunggu nota lain: kunjungan belum bisa dicatat.
    terbuka: rak.length > 0 && rak.every((p) => p.tertunda) ? rak[0].tertunda : null,
    isiUlang,
    syarat: {
      komisi,
      lamaTitip: m.lama_titip_hari,
      hariBuka: m.toko?.hari_buka ?? null,
      ...(await jadwalKemitraan(db, m.id)),
    } satisfies SyaratToko,
    hariIni,
  };
}
