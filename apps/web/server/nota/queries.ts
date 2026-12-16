import "server-only";
import { cache } from "react";
import { keTanggalWib, statusTampil, type StatusLokasi, type StatusNota, type StatusTampilNota } from "@/lib/nota";
import type { Enums } from "@/lib/supabase/database.types";
import { wajibPeran } from "@/server/auth/sesi";
import type { ProdukHitung } from "@/server/titipan/queries";
import { buatKlienServer } from "@/server/supabase/server";

// Query nota dipakai bersama UMKM dan toko (P6). RLS membatasi baris ke para pihak nota;
// fungsi di sini juga memastikan kemitraannya milik pengguna dengan peran yang diminta.

export type PeranNota = "umkm" | "toko";
type Peran = PeranNota;

// Ambil seluruh baris yang diizinkan RLS, bukan hanya 1000 baris pertama.
async function semua<T>(
  ambil: (awal: number, akhir: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const hasil: T[] = [];
  const ukuran = 500;
  for (let awal = 0; ; awal += ukuran) {
    const { data, error } = await ambil(awal, awal + ukuran - 1);
    if (error || !data) throw new Error("Data nota gagal dimuat.");
    hasil.push(...data);
    if (data.length < ukuran) return hasil;
  }
}

const PILIH_KEMITRAAN =
  "id, umkm_id, toko_id, umkm:umkm!kemitraan_umkm_id_fkey(nama_usaha), toko:toko!kemitraan_toko_id_fkey(nama), mandiri:toko_mandiri!kemitraan_toko_mandiri_id_fkey(nama)";

type KemitraanNama = {
  id: string;
  umkm_id: string;
  toko_id: string | null;
  umkm: { nama_usaha: string } | null;
  toko: { nama: string } | null;
  mandiri: { nama: string } | null;
};

function namaToko(k: KemitraanNama): string {
  return k.toko?.nama ?? k.mandiri?.nama ?? "Toko";
}

function namaUmkm(k: KemitraanNama): string {
  return k.umkm?.nama_usaha ?? "UMKM";
}

// ---------------------------------------------------------------------------
// Daftar nota
// ---------------------------------------------------------------------------

export const FILTER_NOTA = ["semua", "menunggu", "belum_dibayar", "lunas", "terlambat"] as const;
export type FilterNota = (typeof FILTER_NOTA)[number];

export function adalahFilterNota(nilai: unknown): nilai is FilterNota {
  return typeof nilai === "string" && (FILTER_NOTA as readonly string[]).includes(nilai);
}

function cocokFilter(s: StatusTampilNota, filter: FilterNota): boolean {
  switch (filter) {
    case "semua":
      return true;
    case "menunggu":
      return s === "menunggu_konfirmasi" || s === "disanggah";
    case "belum_dibayar":
      return s === "belum_dibayar" || s === "dibayar_menurut_toko" || s === "bermasalah";
    case "lunas":
      return s === "lunas";
    case "terlambat":
      return s === "terlambat";
  }
}

// Status yang menunggu tindakan pengguna, ditaruh paling atas.
const PERLU_TINDAKAN: Record<Peran, readonly StatusTampilNota[]> = {
  umkm: ["disanggah", "dibayar_menurut_toko", "bermasalah", "terlambat"],
  toko: ["menunggu_konfirmasi", "terlambat", "bermasalah", "belum_dibayar"],
};

export type RingkasNota = {
  id: string;
  nomor: string;
  // Nama pihak lain: toko untuk UMKM, nama usaha untuk toko.
  namaMitra: string;
  status: StatusNota;
  statusTampil: StatusTampilNota;
  total: number;
  jatuhTempo: string | null;
  dihitungPada: string;
};

export async function daftarNota(
  peran: Peran,
  filter: FilterNota,
): Promise<{
  namaSaya: string;
  hariIni: string;
  adaNota: boolean;
  // Nota yang sudah dikonfirmasi tetapi belum lunas (kepala halaman Setoran toko).
  belumLunas: { jumlah: number; total: number };
  // Nota yang bisa ditandai bayar toko (belum dibayar, terlambat, bermasalah), paling mendesak
  // dulu: terlambat, bermasalah, lalu jatuh tempo terdekat. Tidak terpengaruh filter.
  perluDibayar: RingkasNota[];
  nota: RingkasNota[];
}> {
  const pengguna = await wajibPeran(peran);
  const db = await buatKlienServer();
  const hariIni = keTanggalWib(new Date());

  const [mitra, nota, profil] = await Promise.all([
    semua((a, b) =>
      db
        .from("kemitraan")
        .select(PILIH_KEMITRAAN)
        .eq(peran === "umkm" ? "umkm_id" : "toko_id", pengguna.id)
        .order("id")
        .range(a, b),
    ),
    semua((a, b) =>
      db
        .from("nota")
        .select("id, nomor, kemitraan_id, status, total_tagihan, jatuh_tempo, dihitung_pada")
        .order("dihitung_pada", { ascending: false })
        .order("id")
        .range(a, b),
    ),
    peran === "umkm"
      ? db.from("umkm").select("nama:nama_usaha").eq("id", pengguna.id).maybeSingle()
      : db.from("toko").select("nama").eq("id", pengguna.id).maybeSingle(),
  ]);

  const mitraMap = new Map(mitra.map((m) => [m.id, m]));
  const semuaNota = nota.flatMap((n): RingkasNota[] => {
    const m = mitraMap.get(n.kemitraan_id);
    if (!m) return [];
    return [
      {
        id: n.id,
        nomor: n.nomor,
        namaMitra: peran === "umkm" ? namaToko(m) : namaUmkm(m),
        status: n.status,
        statusTampil: statusTampil(n.status, n.jatuh_tempo, hariIni),
        total: n.total_tagihan,
        jatuhTempo: n.jatuh_tempo,
        dihitungPada: n.dihitung_pada,
      },
    ];
  });

  const prioritas = PERLU_TINDAKAN[peran];
  const terpilih = semuaNota
    .filter((n) => cocokFilter(n.statusTampil, filter))
    .sort((x, y) => {
      const px = prioritas.includes(x.statusTampil) ? 0 : 1;
      const py = prioritas.includes(y.statusTampil) ? 0 : 1;
      if (px !== py) return px - py;
      return y.dihitungPada.localeCompare(x.dihitungPada);
    });

  const terkonfirmasiBelumLunas = semuaNota.filter(
    (n) => n.status === "belum_dibayar" || n.status === "dibayar_menurut_toko" || n.status === "bermasalah",
  );

  return {
    namaSaya: profil.data?.nama ?? pengguna.nama,
    hariIni,
    adaNota: semuaNota.length > 0,
    belumLunas: {
      jumlah: terkonfirmasiBelumLunas.length,
      total: terkonfirmasiBelumLunas.reduce((jumlah, n) => jumlah + n.total, 0),
    },
    perluDibayar: semuaNota
      .filter((n) => n.status === "belum_dibayar" || n.status === "bermasalah")
      .sort((x, y) => {
        const urut = (n: RingkasNota) => (n.statusTampil === "terlambat" ? 0 : n.statusTampil === "bermasalah" ? 1 : 2);
        if (urut(x) !== urut(y)) return urut(x) - urut(y);
        return (x.jatuhTempo ?? "9999-12-31").localeCompare(y.jatuhTempo ?? "9999-12-31");
      }),
    nota: terpilih,
  };
}

// ---------------------------------------------------------------------------
// Detail nota
// ---------------------------------------------------------------------------

// Baris struk: nota_baris versi berlaku dijumlahkan per produk dan harga terkunci.
export type BarisStruk = {
  produkId: string;
  nama: string;
  satuan: string;
  hargaJual: number;
  hargaSetor: number;
  dititip: number;
  sisa: number;
  retur: number;
  ditarik: number;
  terjual: number;
  subtotal: number;
};

export type PeristiwaNota = {
  id: number;
  jenis: Enums<"jenis_peristiwa_nota">;
  versi: number;
  alasan: string | null;
  pada: string;
};

export type TandaBayar = {
  metode: Enums<"metode_bayar">;
  ditandaiPada: string;
  catatan: string | null;
  // Signed URL bucket bukti-bayar, berlaku 10 menit.
  buktiUrl: string | null;
};

// Data lembar "Ada yang tidak sesuai" (toko): per produk di nota versi berlaku.
export type ProdukSanggah = {
  produkId: string;
  nama: string;
  satuan: string;
  // Total sisa_awal semua item produk ini di nota (batas atas stepper).
  dititip: number;
  // Sisa akhir menurut UMKM di versi berlaku (nilai awal stepper).
  sisaUmkm: number;
};

export type DetailNota = {
  id: string;
  nomor: string;
  kemitraanId: string;
  tokoTerdaftar: boolean;
  namaToko: string;
  namaUmkm: string;
  versi: number;
  status: StatusNota;
  statusTampil: StatusTampilNota;
  total: number;
  dihitungPada: string;
  jatuhTempo: string | null;
  dikonfirmasiPada: string | null;
  lunasPada: string | null;
  statusLokasi: StatusLokasi | null;
  catatan: string | null;
  baris: BarisStruk[];
  peristiwa: PeristiwaNota[];
  // Alasan sanggahan terakhir, untuk nota berstatus disanggah.
  alasanSanggah: string | null;
  // Tanda bayar toko yang masih menunggu tanggapan UMKM.
  tandaBayar: TandaBayar | null;
  lunasOtomatisHari: number;
  // Alasan "Belum diterima" terakhir, untuk nota berstatus bermasalah.
  alasanBelumDiterima: string | null;
  // Hanya diisi untuk toko saat nota menunggu konfirmasi; selain itu kosong.
  produkSanggah: ProdukSanggah[];
};

const MENIT_BUKTI = 10;

// null bila nota tidak ada atau bukan milik pengguna dengan peran itu. Di-cache per permintaan
// (lihat ambilNota) karena generateMetadata dan halaman sama-sama membacanya.
async function bacaNota(peran: Peran, id: string): Promise<DetailNota | null> {
  const pengguna = await wajibPeran(peran);
  const db = await buatKlienServer();

  const { data: n, error } = await db
    .from("nota")
    .select(
      "id, nomor, kemitraan_id, status, versi_berlaku, total_tagihan, dihitung_pada, jatuh_tempo, dikonfirmasi_pada, lunas_pada, status_lokasi, catatan",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Data nota gagal dimuat.");
  if (!n) return null;

  const { data: m } = await db.from("kemitraan").select(PILIH_KEMITRAAN).eq("id", n.kemitraan_id).maybeSingle();
  if (!m || (peran === "umkm" ? m.umkm_id : m.toko_id) !== pengguna.id) return null;

  const [versi, peristiwa, pembayaran, pengaturan] = await Promise.all([
    db.from("nota_versi").select("id").eq("nota_id", n.id).eq("versi", n.versi_berlaku).maybeSingle(),
    db
      .from("nota_peristiwa")
      .select("id, jenis, versi, alasan, dibuat_pada")
      .eq("nota_id", n.id)
      .order("dibuat_pada")
      .order("id"),
    db
      .from("pembayaran")
      .select("metode, ditandai_pada, catatan, bukti_path, status")
      .eq("nota_id", n.id)
      .order("ditandai_pada", { ascending: false }),
    db.from("pengaturan").select("nilai").eq("kunci", "lunas_otomatis_hari").maybeSingle(),
  ]);
  if (versi.error || peristiwa.error || pembayaran.error) throw new Error("Data nota gagal dimuat.");

  // Disimpan ke konstanta: penyempitan tipe tidak berlaku di dalam fungsi panah di bawah.
  const versiId = versi.data?.id;
  const barisDb = versiId
    ? await semua((a, b) =>
        db
          .from("nota_baris")
          .select(
            "produk_id, sisa_awal, sisa_akhir, retur, ditarik, laku, harga_jual, harga_setor, subtotal, produk:produk!nota_baris_produk_id_fkey(nama, satuan)",
          )
          .eq("nota_versi_id", versiId)
          .order("id")
          .range(a, b),
      )
    : [];

  const grup = new Map<string, BarisStruk>();
  for (const b of barisDb) {
    const kunci = `${b.produk_id}:${b.harga_jual}:${b.harga_setor}`;
    const ada = grup.get(kunci);
    if (ada) {
      ada.dititip += b.sisa_awal;
      ada.sisa += b.sisa_akhir;
      ada.retur += b.retur;
      ada.ditarik += b.ditarik;
      ada.terjual += b.laku;
      ada.subtotal += b.subtotal ?? b.laku * b.harga_setor;
    } else {
      grup.set(kunci, {
        produkId: b.produk_id,
        nama: b.produk?.nama ?? "Produk",
        satuan: b.produk?.satuan ?? "unit",
        hargaJual: b.harga_jual,
        hargaSetor: b.harga_setor,
        dititip: b.sisa_awal,
        sisa: b.sisa_akhir,
        retur: b.retur,
        ditarik: b.ditarik,
        terjual: b.laku,
        subtotal: b.subtotal ?? b.laku * b.harga_setor,
      });
    }
  }

  const riwayat: PeristiwaNota[] = (peristiwa.data ?? []).map((p) => ({
    id: p.id,
    jenis: p.jenis,
    versi: p.versi,
    alasan: p.alasan,
    pada: p.dibuat_pada,
  }));
  const sanggahan = riwayat.filter((p) => p.jenis === "disanggah").at(-1);

  let tandaBayar: TandaBayar | null = null;
  const menunggu = (pembayaran.data ?? []).find((p) => p.status === "menunggu");
  if (n.status === "dibayar_menurut_toko" && menunggu) {
    let buktiUrl: string | null = null;
    if (menunggu.bukti_path) {
      const { data } = await db.storage.from("bukti-bayar").createSignedUrl(menunggu.bukti_path, MENIT_BUKTI * 60);
      buktiUrl = data?.signedUrl ?? null;
    }
    tandaBayar = {
      metode: menunggu.metode,
      ditandaiPada: menunggu.ditandai_pada,
      catatan: menunggu.catatan,
      buktiUrl,
    };
  }

  const hariOtomatis = Number(pengaturan.data?.nilai);
  const belumDiterima = riwayat.filter((p) => p.jenis === "belum_diterima").at(-1);

  // Lembar sanggah toko: sisa akhir versi UMKM dari nota_input, batas dari total dititip.
  let produkSanggah: ProdukSanggah[] = [];
  if (peran === "toko" && n.status === "menunggu_konfirmasi" && versiId) {
    const { data: input, error: galatInput } = await db
      .from("nota_input")
      .select("produk_id, sisa_akhir, retur, ditarik")
      .eq("nota_versi_id", versiId);
    if (galatInput) throw new Error("Data nota gagal dimuat.");
    const perProduk = new Map<string, ProdukSanggah>();
    for (const b of barisDb) {
      const ada = perProduk.get(b.produk_id);
      if (ada) ada.dititip += b.sisa_awal;
      else
        perProduk.set(b.produk_id, {
          produkId: b.produk_id,
          nama: b.produk?.nama ?? "Produk",
          satuan: b.produk?.satuan ?? "unit",
          dititip: b.sisa_awal,
          sisaUmkm: 0,
        });
    }
    for (const i of input ?? []) {
      const p = perProduk.get(i.produk_id);
      // Alur v2: yang dibandingkan toko adalah jumlah kembali (semua sisa dibawa pulang).
      if (p) p.sisaUmkm = i.sisa_akhir + i.retur + i.ditarik;
    }
    produkSanggah = [...perProduk.values()].sort((x, y) => x.nama.localeCompare(y.nama, "id"));
  }

  return {
    id: n.id,
    nomor: n.nomor,
    kemitraanId: m.id,
    tokoTerdaftar: m.toko_id !== null,
    namaToko: namaToko(m),
    namaUmkm: namaUmkm(m),
    versi: n.versi_berlaku,
    status: n.status,
    statusTampil: statusTampil(n.status, n.jatuh_tempo, keTanggalWib(new Date())),
    total: n.total_tagihan,
    dihitungPada: n.dihitung_pada,
    jatuhTempo: n.jatuh_tempo,
    dikonfirmasiPada: n.dikonfirmasi_pada,
    lunasPada: n.lunas_pada,
    statusLokasi: n.status_lokasi,
    catatan: n.catatan,
    baris: [...grup.values()].sort((x, y) => x.nama.localeCompare(y.nama, "id") || x.hargaSetor - y.hargaSetor),
    peristiwa: riwayat,
    alasanSanggah: n.status === "disanggah" ? (sanggahan?.alasan ?? null) : null,
    tandaBayar,
    lunasOtomatisHari: Number.isInteger(hariOtomatis) && hariOtomatis > 0 ? hariOtomatis : 7,
    alasanBelumDiterima: n.status === "bermasalah" ? (belumDiterima?.alasan ?? null) : null,
    produkSanggah,
  };
}

// ---------------------------------------------------------------------------
// Revisi hitungan (UMKM)
// ---------------------------------------------------------------------------

export type IsianRevisi = { sisa: number; retur: number; ditarik: number };

export type FormRevisi = {
  id: string;
  nomor: string;
  namaToko: string;
  versi: number;
  total: number;
  alasanSanggah: string | null;
  // Item versi berlaku per produk (sama dengan item versi 1: revisi tidak mengubah daftar item).
  produk: ProdukHitung[];
  // Isian versi berlaku per produk, sebagai nilai awal form.
  isian: Record<string, IsianRevisi>;
};

export const ambilNota = cache(bacaNota);

// null: bukan nota milik UMKM ini (404). "tidak_bisa": nota sudah dikonfirmasi atau lunas.
export async function ambilFormRevisi(id: string): Promise<FormRevisi | "tidak_bisa" | null> {
  const pengguna = await wajibPeran("umkm");
  const db = await buatKlienServer();

  const { data: n, error } = await db
    .from("nota")
    .select("id, nomor, kemitraan_id, status, versi_berlaku, total_tagihan")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Data nota gagal dimuat.");
  if (!n) return null;
  const { data: m } = await db.from("kemitraan").select(PILIH_KEMITRAAN).eq("id", n.kemitraan_id).maybeSingle();
  if (!m || m.umkm_id !== pengguna.id) return null;
  if (n.status !== "menunggu_konfirmasi" && n.status !== "disanggah") return "tidak_bisa";

  const [versi, sanggahan] = await Promise.all([
    db.from("nota_versi").select("id").eq("nota_id", n.id).eq("versi", n.versi_berlaku).maybeSingle(),
    db
      .from("nota_peristiwa")
      .select("alasan")
      .eq("nota_id", n.id)
      .eq("jenis", "disanggah")
      .order("dibuat_pada", { ascending: false })
      .order("id", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  const versiId = versi.data?.id;
  if (versi.error || sanggahan.error || !versiId) throw new Error("Data nota gagal dimuat.");

  const [baris, input] = await Promise.all([
    semua((a, b) =>
      db
        .from("nota_baris")
        .select(
          "surat_titip_item_id, produk_id, sisa_awal, harga_jual, harga_setor, produk:produk!nota_baris_produk_id_fkey(nama, satuan), item:surat_titip_item!nota_baris_surat_titip_item_id_fkey(surat:surat_titip!surat_titip_item_surat_titip_id_fkey(diantar_pada))",
        )
        .eq("nota_versi_id", versiId)
        .order("id")
        .range(a, b),
    ),
    db.from("nota_input").select("produk_id, sisa_akhir, retur, ditarik").eq("nota_versi_id", versiId),
  ]);
  if (input.error) throw new Error("Data nota gagal dimuat.");

  const perProduk = new Map<string, ProdukHitung>();
  for (const b of baris) {
    const diantarPada = b.item?.surat?.diantar_pada;
    if (!diantarPada) throw new Error("Data pengantaran nota tidak lengkap.");
    let p = perProduk.get(b.produk_id);
    if (!p) {
      p = { id: b.produk_id, nama: b.produk?.nama ?? "Produk", satuan: b.produk?.satuan ?? "unit", item: [] };
      perProduk.set(b.produk_id, p);
    }
    p.item.push({
      id: b.surat_titip_item_id,
      produkId: b.produk_id,
      diantarPada,
      sisaAwal: b.sisa_awal,
      hargaJual: b.harga_jual,
      hargaSetor: b.harga_setor,
    });
  }

  const isian: Record<string, IsianRevisi> = {};
  for (const i of input.data ?? []) {
    isian[i.produk_id] = { sisa: i.sisa_akhir, retur: i.retur, ditarik: i.ditarik };
  }

  return {
    id: n.id,
    nomor: n.nomor,
    namaToko: namaToko(m),
    versi: n.versi_berlaku,
    total: n.total_tagihan,
    alasanSanggah: n.status === "disanggah" ? (sanggahan.data?.alasan ?? null) : null,
    produk: [...perProduk.values()].sort((x, y) => x.nama.localeCompare(y.nama, "id")),
    isian,
  };
}
