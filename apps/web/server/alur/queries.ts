import "server-only";
import { kunciTagihan } from "@/lib/nota/tahap-bayar";
import { cache } from "react";
import { wajibPeran } from "@/server/auth/sesi";
import { buatKlienServer } from "@/server/supabase/server";
import { hariIniWib, tanggalWib } from "@/server/alur/umum";
import { laporanToko, laporanUmkm, selesaiDihitung, type BarisKunjungan, type Periode } from "@/lib/laporan/akuntansi";
import { saranPerToko } from "@/lib/saran/produksi";
import { tambahHari, teksJadwalBayar } from "@/lib/titip/aturan";
import { jadwalKemitraan } from "@/server/alur/titip";
import { ajakanMenungguUmkm } from "@/server/kemitraan/ajakan";

type Peran = "umkm" | "toko";
type Db = Awaited<ReturnType<typeof buatKlienServer>>;

// ---------------------------------------------------------------------------
// Tagihan = kunjungan terkonfirmasi yang dikelompokkan per (kemitraan, jatuh tempo).
// ---------------------------------------------------------------------------

export type StatusTagihan = "belum_dibayar" | "terlambat" | "dibayar_menurut_toko" | "bermasalah" | "lunas";

export const LABEL_STATUS_TAGIHAN: Record<StatusTagihan, string> = {
  belum_dibayar: "Belum dibayar",
  terlambat: "Terlambat",
  dibayar_menurut_toko: "Dibayar menurut toko",
  bermasalah: "Bermasalah",
  lunas: "Lunas",
};

export type Tagihan = {
  notaId: string; // jangkar: kunjungan pertama dalam tagihan
  kemitraanId: string;
  jatuhTempo: string;
  pihak: string;
  pihakId: string | null;
  mandiri: boolean;
  total: number;
  jumlahKunjungan: number;
  status: StatusTagihan;
  nota: Array<{ id: string; nomor: string; total: number; status: string; dihitungPada: string }>;
};

type NotaRingkas = {
  id: string;
  pembayaran: { ditandai_pada: string }[] | null;
  nomor: string;
  status: string;
  total_tagihan: number;
  jatuh_tempo: string | null;
  kemitraan_id: string;
  dihitung_pada: string;
  kemitraan: {
    umkm_id: string;
    toko_id: string | null;
    toko: { nama: string } | null;
    toko_mandiri: { nama: string } | null;
    umkm: { nama_usaha: string } | null;
  } | null;
};

function statusKelompok(status: string[], jatuhTempo: string, hariIni: string): StatusTagihan {
  if (status.every((s) => s === "lunas")) return "lunas";
  if (status.includes("bermasalah")) return "bermasalah";
  if (status.includes("belum_dibayar")) return jatuhTempo < hariIni ? "terlambat" : "belum_dibayar";
  return "dibayar_menurut_toko";
}

function kelompokkan(baris: NotaRingkas[], peran: Peran, hariIni: string): Tagihan[] {
  const peta = new Map<string, NotaRingkas[]>();
  for (const n of baris) {
    const k = kunciTagihan(n);
    if (!k) continue;
    peta.set(k, [...(peta.get(k) ?? []), n]);
  }
  const hasil: Tagihan[] = [];
  for (const grup of peta.values()) {
    grup.sort((a, b) => a.dihitung_pada.localeCompare(b.dihitung_pada) || a.id.localeCompare(b.id));
    const n0 = grup[0];
    const m = n0.kemitraan;
    hasil.push({
      notaId: n0.id,
      kemitraanId: n0.kemitraan_id,
      jatuhTempo: n0.jatuh_tempo!,
      pihak: peran === "umkm" ? m?.toko?.nama ?? m?.toko_mandiri?.nama ?? "Toko" : m?.umkm?.nama_usaha ?? "UMKM",
      pihakId: peran === "umkm" ? m?.toko_id ?? null : m?.umkm_id ?? null,
      mandiri: !m?.toko_id,
      total: grup.reduce((s, n) => s + n.total_tagihan, 0),
      jumlahKunjungan: grup.length,
      status: statusKelompok(grup.map((n) => n.status), n0.jatuh_tempo!, hariIni),
      nota: grup.map((n) => ({ id: n.id, nomor: n.nomor, total: n.total_tagihan, status: n.status, dihitungPada: n.dihitung_pada })),
    });
  }
  const urutan: Record<StatusTagihan, number> = { terlambat: 0, bermasalah: 1, dibayar_menurut_toko: 2, belum_dibayar: 3, lunas: 4 };
  return hasil.sort((a, b) => urutan[a.status] - urutan[b.status] || (a.status === "lunas" ? b.jatuhTempo.localeCompare(a.jatuhTempo) : a.jatuhTempo.localeCompare(b.jatuhTempo)));
}

const KOLOM_NOTA =
  "id,nomor,status,total_tagihan,jatuh_tempo,kemitraan_id,dihitung_pada,pembayaran(ditandai_pada),kemitraan!inner(umkm_id,toko_id,toko(nama),toko_mandiri(nama),umkm(nama_usaha))";

async function notaTagihan(db: Db, peran: Peran, penggunaId: string, opsi: { sejak?: string; kemitraanId?: string } = {}) {
  let q = db.from("nota").select(KOLOM_NOTA)
    .in("status", ["belum_dibayar", "dibayar_menurut_toko", "bermasalah", "lunas"])
    .eq(peran === "umkm" ? "kemitraan.umkm_id" : "kemitraan.toko_id", penggunaId);
  if (opsi.sejak) q = q.gte("jatuh_tempo", opsi.sejak);
  if (opsi.kemitraanId) q = q.eq("kemitraan_id", opsi.kemitraanId);
  const { data, error } = await q.order("dihitung_pada", { ascending: false }).limit(1000);
  if (error) throw new Error("Tagihan gagal dimuat.");
  return (data ?? []) as unknown as NotaRingkas[];
}

export const daftarTagihan = cache(async (peran: Peran) => {
  const pengguna = await wajibPeran(peran);
  const db = await buatKlienServer();
  const hariIni = hariIniWib();
  const baris = await notaTagihan(db, peran, pengguna.id, { sejak: tambahHari(hariIni, -120) });
  // Tagihan lama yang belum lunas tetap tampil.
  const lama = await db.from("nota").select(KOLOM_NOTA)
    .in("status", ["belum_dibayar", "dibayar_menurut_toko", "bermasalah"])
    .eq(peran === "umkm" ? "kemitraan.umkm_id" : "kemitraan.toko_id", pengguna.id)
    .lt("jatuh_tempo", tambahHari(hariIni, -120)).limit(500);
  const semua = [...baris, ...((lama.data ?? []) as unknown as NotaRingkas[])];
  return { hariIni, tagihan: kelompokkan(semua, peran, hariIni) };
});

export type BarisDetail = { produk: string; diantar: number; laku: number; kembali: number; hargaSetor: number; subtotal: number };

export async function detailTagihan(peran: Peran, notaId: string) {
  const pengguna = await wajibPeran(peran);
  const db = await buatKlienServer();
  const { data: n } = await db.from("nota").select("id,kemitraan_id,jatuh_tempo,status,pembayaran(ditandai_pada)").eq("id", notaId).maybeSingle();
  const kunci = n ? kunciTagihan(n) : null;
  if (!n || !kunci) return null;
  const hariIni = hariIniWib();
  const baris = (await notaTagihan(db, peran, pengguna.id, { kemitraanId: n.kemitraan_id }))
    .filter((x) => kunciTagihan(x) === kunci);
  const [t] = kelompokkan(baris, peran, hariIni);
  if (!t) return null;

  const ids = t.nota.map((x) => x.id);
  const [{ data: versi }, { data: bayar }, { data: wa }] = await Promise.all([
    db.from("nota_versi")
      .select("nota_id,versi,nota!inner(versi_berlaku),nota_baris(produk_id,sisa_awal,laku,retur,ditarik,sisa_akhir,harga_setor,subtotal,produk(nama))")
      .in("nota_id", ids),
    db.from("pembayaran").select("nota_id,metode,status,ditandai_pada,catatan,bukti_path").in("nota_id", ids)
      .order("ditandai_pada", { ascending: false }),
    t.pihakId && !t.mandiri ? db.rpc("nomor_wa", { p_pengguna: t.pihakId }) : Promise.resolve({ data: null }),
  ]);

  const rincian = new Map<string, BarisDetail[]>();
  for (const v of versi ?? []) {
    if (v.versi !== v.nota.versi_berlaku) continue;
    const per = new Map<string, BarisDetail>();
    for (const b of v.nota_baris) {
      const nama = b.produk?.nama ?? "Produk";
      const r = per.get(b.produk_id) ?? { produk: nama, diantar: 0, laku: 0, kembali: 0, hargaSetor: b.harga_setor, subtotal: 0 };
      r.diantar += b.sisa_awal;
      r.laku += b.laku;
      r.kembali += b.retur + b.ditarik + b.sisa_akhir;
      r.subtotal += b.subtotal ?? b.laku * b.harga_setor;
      per.set(b.produk_id, r);
    }
    rincian.set(v.nota_id, [...per.values()]);
  }

  const tandaBayar = (bayar ?? []).find((b) => b.status === "menunggu" || b.status === "diterima") ?? (bayar ?? [])[0] ?? null;
  return {
    ...t,
    hariIni,
    rincian,
    tandaBayar: tandaBayar ? { metode: tandaBayar.metode, status: tandaBayar.status, pada: tandaBayar.ditandai_pada, catatan: tandaBayar.catatan } : null,
    noWa: (wa as string | null) ?? null,
  };
}

// ---------------------------------------------------------------------------
// Beranda UMKM
// ---------------------------------------------------------------------------

export type TokoBeranda = {
  kemitraanId: string;
  nama: string;
  tokoId: string | null;
  mandiri: boolean;
  status: string;
  diRak: number;
  ambil: string | null;
  terbuka: { id: string; status: string } | null;
  saran: number | null;
  kunjunganTerakhir: string | null;
};

export async function berandaUmkm() {
  const pengguna = await wajibPeran("umkm");
  const db = await buatKlienServer();
  const hariIni = hariIniWib();
  const sejak = tambahHari(hariIni, -35);

  const { data: mitra } = await db.from("kemitraan")
    .select("id,status,toko_id,toko_mandiri_id,toko(nama),toko_mandiri(nama)")
    .eq("umkm_id", pengguna.id).in("status", ["diajukan", "aktif"]);
  const ids = (mitra ?? []).map((m) => m.id);

  const [{ data: item }, { data: nota }, { data: pengaturan }, tagihan] = await Promise.all([
    ids.length ? db.from("surat_titip_item").select("sisa,kedaluwarsa,surat_titip!inner(kemitraan_id)").in("surat_titip.kemitraan_id", ids).gt("sisa", 0) : Promise.resolve({ data: [] }),
    ids.length ? db.from("nota").select("id,status,kemitraan_id,dihitung_pada,versi_berlaku,nota_versi(versi,nota_baris(laku))").in("kemitraan_id", ids).gte("dihitung_pada", `${sejak}T00:00:00+07:00`) : Promise.resolve({ data: [] }),
    db.from("pengaturan").select("kunci,nilai").in("kunci", ["saran_minggu", "saran_cadangan_persen", "saran_minimal_kunjungan"]),
    daftarTagihan("umkm"),
  ]);
  const ajakan = await ajakanMenungguUmkm(pengguna.id);
  const atur = new Map((pengaturan ?? []).map((p) => [p.kunci, Number(p.nilai)]));
  const minimal = atur.get("saran_minimal_kunjungan") ?? 3;

  const toko: TokoBeranda[] = (mitra ?? []).map((m) => {
    const it = (item ?? []).filter((i) => i.surat_titip.kemitraan_id === m.id);
    const nt = (nota ?? []).filter((x) => x.kemitraan_id === m.id);
    const terbuka = nt.find((x) => x.status === "menunggu_konfirmasi" || x.status === "disanggah");
    const riwayat = nt
      .filter((x) => x.status !== "menunggu_konfirmasi" && x.status !== "disanggah")
      .map((x) => ({
        tanggal: tanggalWib(x.dihitung_pada),
        laku: (x.nota_versi.find((v) => v.versi === x.versi_berlaku)?.nota_baris ?? []).reduce((s, b) => s + b.laku, 0),
      }));
    const terakhir = nt.map((x) => x.dihitung_pada).sort().at(-1) ?? null;
    return {
      kemitraanId: m.id,
      nama: m.toko?.nama ?? m.toko_mandiri?.nama ?? "Toko",
      tokoId: m.toko_id,
      mandiri: m.toko_mandiri_id !== null,
      status: m.status,
      diRak: it.reduce((s, i) => s + i.sisa, 0),
      ambil: it.map((i) => i.kedaluwarsa).sort()[0] ?? null,
      terbuka: terbuka ? { id: terbuka.id, status: terbuka.status } : null,
      saran: riwayat.length >= minimal
        ? saranPerToko(riwayat, hariIni, { minggu: atur.get("saran_minggu") ?? 4, cadanganPersen: atur.get("saran_cadangan_persen") ?? 10 })
        : null,
      kunjunganTerakhir: terakhir ? tanggalWib(terakhir) : null,
    };
  });
  toko.sort((a, b) => (a.ambil ?? "9999").localeCompare(b.ambil ?? "9999") || a.nama.localeCompare(b.nama));

  const perluDicek = tagihan.tagihan.filter((t) => t.status === "dibayar_menurut_toko");
  const belumLunas = tagihan.tagihan.filter((t) => t.status !== "lunas");
  return {
    hariIni,
    ajakan,
    nama: pengguna.nama,
    toko,
    perluDicek,
    piutang: belumLunas.reduce((s, t) => s + t.total, 0),
    terlambat: belumLunas.filter((t) => t.status === "terlambat").length,
  };
}

// ---------------------------------------------------------------------------
// Beranda toko
// ---------------------------------------------------------------------------

export async function berandaToko() {
  const pengguna = await wajibPeran("toko");
  const db = await buatKlienServer();
  const hariIni = hariIniWib();

  const { data: mitra } = await db.from("kemitraan")
    .select("id,status,umkm_id,dibuat_pada,lama_titip_hari,umkm(nama_usaha,kelurahan,kota)")
    .eq("toko_id", pengguna.id).in("status", ["diajukan", "aktif"]);
  const ids = (mitra ?? []).map((m) => m.id);

  const [{ data: item }, { data: menunggu }, tagihan] = await Promise.all([
    ids.length
      ? db.from("surat_titip_item")
          .select("jumlah,sisa,harga_jual,harga_setor,kedaluwarsa,produk(nama,satuan),surat_titip!inner(kemitraan_id,diantar_pada)")
          .in("surat_titip.kemitraan_id", ids).gt("sisa", 0)
      : Promise.resolve({ data: [] }),
    ids.length
      ? db.from("nota").select("id,nomor,total_tagihan,dihitung_pada,kemitraan_id,status").in("kemitraan_id", ids)
          .in("status", ["menunggu_konfirmasi", "disanggah"])
      : Promise.resolve({ data: [] }),
    daftarTagihan("toko"),
  ]);

  const nama = new Map((mitra ?? []).map((m) => [m.id, m.umkm?.nama_usaha ?? "UMKM"]));
  const diajukan = (mitra ?? []).filter((m) => m.status === "diajukan");
  // Kesepakatan pilihan UMKM ikut ditampilkan agar toko tahu apa yang disetujui saat menekan Terima.
  const jadwal = new Map(await Promise.all(diajukan.map(async (m) => [m.id, await jadwalKemitraan(db, m.id)] as const)));
  const titipanBaru = diajukan.map((m) => {
    const it = (item ?? []).filter((i) => i.surat_titip.kemitraan_id === m.id);
    const j = jadwal.get(m.id);
    return {
      jadwalBayar: teksJadwalBayar(j?.jadwalBayar, j?.hariBayar),
      lamaTitip: m.lama_titip_hari as number | null,
      kemitraanId: m.id,
      umkmId: m.umkm_id,
      nama: m.umkm?.nama_usaha ?? "UMKM",
      wilayah: [m.umkm?.kelurahan, m.umkm?.kota].filter(Boolean).join(", "),
      barang: it.map((i) => ({
        nama: i.produk?.nama ?? "Produk", satuan: i.produk?.satuan ?? "", jumlah: i.jumlah,
        hargaJual: i.harga_jual, hargaSetor: i.harga_setor, ambil: i.kedaluwarsa,
      })),
    };
  });

  const rak = (mitra ?? []).filter((m) => m.status === "aktif").map((m) => {
    const it = (item ?? []).filter((i) => i.surat_titip.kemitraan_id === m.id);
    return {
      kemitraanId: m.id,
      umkmId: m.umkm_id,
      nama: m.umkm?.nama_usaha ?? "UMKM",
      barang: it.reduce((s, i) => s + i.sisa, 0),
      ambil: it.map((i) => i.kedaluwarsa).sort()[0] ?? null,
      produk: [...new Set(it.map((i) => i.produk?.nama ?? "Produk"))],
    };
  }).filter((r) => r.barang > 0).sort((a, b) => (a.ambil ?? "").localeCompare(b.ambil ?? ""));

  const harusBayar = tagihan.tagihan.filter((t) => t.status === "belum_dibayar" || t.status === "terlambat" || t.status === "bermasalah");
  return {
    hariIni,
    titipanBaru,
    menunggu: (menunggu ?? []).map((n) => ({ ...n, nama: nama.get(n.kemitraan_id) ?? "UMKM" })),
    harusBayar,
    hutang: harusBayar.reduce((s, t) => s + t.total, 0),
    rak,
  };
}

// ---------------------------------------------------------------------------
// Laporan
// ---------------------------------------------------------------------------

async function barisKunjungan(db: Db, peran: Peran, penggunaId: string, awal: string, akhir: string) {
  const { data, error } = await db.from("nota")
    .select("id,dihitung_pada,versi_berlaku,kemitraan!inner(umkm_id,toko_id,toko(nama),toko_mandiri(nama),umkm(nama_usaha)),nota_versi(versi,nota_baris(produk_id,laku,retur,ditarik,harga_jual,harga_setor,produk(nama)))")
    .eq(peran === "umkm" ? "kemitraan.umkm_id" : "kemitraan.toko_id", penggunaId)
    .in("status", ["belum_dibayar", "dibayar_menurut_toko", "bermasalah", "lunas"])
    .gte("dihitung_pada", `${awal}T00:00:00+07:00`)
    .lte("dihitung_pada", `${akhir}T23:59:59.999+07:00`)
    .limit(2000);
  if (error) throw new Error("Laporan gagal dimuat.");
  return data ?? [];
}

export async function laporanSaya(peran: Peran, rentang: { periode: Periode | "kustom"; awal: string; akhir: string }) {
  const pengguna = await wajibPeran(peran);
  const db = await buatKlienServer();
  const { periode, awal, akhir } = rentang;
  const [kunjungan, { data: biaya }, tagihan] = await Promise.all([
    barisKunjungan(db, peran, pengguna.id, awal, akhir),
    db.from("pengeluaran").select("id,tanggal,kategori,jumlah,catatan").eq("pemilik_id", pengguna.id)
      .gte("tanggal", awal).lte("tanggal", akhir).order("tanggal", { ascending: false }),
    daftarTagihan(peran),
  ]);

  const produkIds = new Set<string>();
  const baris: Array<BarisKunjungan & { umkm: string }> = [];
  for (const n of kunjungan) {
    const v = n.nota_versi.find((x) => x.versi === n.versi_berlaku);
    for (const b of v?.nota_baris ?? []) {
      produkIds.add(b.produk_id);
      baris.push({
        produkId: b.produk_id,
        produk: b.produk?.nama ?? "Produk",
        tokoKey: n.kemitraan.toko_id ?? `m-${n.kemitraan.toko_mandiri?.nama ?? ""}`,
        toko: n.kemitraan.toko?.nama ?? n.kemitraan.toko_mandiri?.nama ?? "Toko",
        umkm: n.kemitraan.umkm?.nama_usaha ?? "UMKM",
        selesai: selesaiDihitung(b),
        laku: b.laku,
        dibuang: b.retur,
        hargaJual: b.harga_jual,
        hargaSetor: b.harga_setor,
        modal: null,
      });
    }
  }
  const totalBiaya = (biaya ?? []).reduce((s, b) => s + b.jumlah, 0);
  const belumLunas = tagihan.tagihan.filter((t) => t.status !== "lunas").reduce((s, t) => s + t.total, 0);

  if (peran === "umkm") {
    const { data: modal } = produkIds.size
      ? await db.from("produk_biaya").select("produk_id,modal").in("produk_id", [...produkIds])
      : { data: [] };
    const peta = new Map((modal ?? []).map((m) => [m.produk_id, m.modal]));
    for (const b of baris) b.modal = peta.get(b.produkId) ?? null;
    return { peran, periode, awal, akhir, umkm: laporanUmkm(baris, totalBiaya), toko: null, piutang: belumLunas, biaya: biaya ?? [] };
  }
  return { peran, periode, awal, akhir, umkm: null, toko: laporanToko(baris, totalBiaya), piutang: belumLunas, biaya: biaya ?? [] };
}

// ---------------------------------------------------------------------------
// Riwayat (bisa difilter tanggal WIB, inklusif)
// ---------------------------------------------------------------------------

export type RentangRiwayat = { dari?: string; sampai?: string };
const awalHari = (t: string) => `${t}T00:00:00+07:00`;
const akhirHari = (t: string) => `${t}T23:59:59.999+07:00`;

export async function riwayatPengantaran(peran: Peran, r: RentangRiwayat = {}) {
  const pengguna = await wajibPeran(peran);
  const db = await buatKlienServer();
  let k = db.from("surat_titip")
    .select("id,diantar_pada,status_lokasi,kemitraan!inner(umkm_id,toko_id,toko(nama),toko_mandiri(nama),umkm(nama_usaha)),surat_titip_item(jumlah,harga_setor,produk(nama))")
    .eq(peran === "umkm" ? "kemitraan.umkm_id" : "kemitraan.toko_id", pengguna.id);
  if (r.dari) k = k.gte("diantar_pada", awalHari(r.dari));
  if (r.sampai) k = k.lte("diantar_pada", akhirHari(r.sampai));
  const { data } = await k.order("diantar_pada", { ascending: false }).limit(r.dari || r.sampai ? 500 : 100);
  return (data ?? []).map((s) => ({
    id: s.id,
    pada: s.diantar_pada,
    pihak: peran === "umkm" ? s.kemitraan.toko?.nama ?? s.kemitraan.toko_mandiri?.nama ?? "Toko" : s.kemitraan.umkm?.nama_usaha ?? "UMKM",
    barang: s.surat_titip_item.reduce((t, i) => t + i.jumlah, 0),
    nilai: s.surat_titip_item.reduce((t, i) => t + i.jumlah * i.harga_setor, 0),
    produk: s.surat_titip_item.map((i) => `${i.produk?.nama ?? "Produk"} ${i.jumlah}`).join(", "),
  }));
}

export async function riwayatKunjungan(peran: Peran, r: RentangRiwayat = {}) {
  const pengguna = await wajibPeran(peran);
  const db = await buatKlienServer();
  let k = db.from("nota")
    .select("id,nomor,status,total_tagihan,dihitung_pada,kemitraan!inner(umkm_id,toko_id,toko(nama),toko_mandiri(nama),umkm(nama_usaha))")
    .eq(peran === "umkm" ? "kemitraan.umkm_id" : "kemitraan.toko_id", pengguna.id);
  if (r.dari) k = k.gte("dihitung_pada", awalHari(r.dari));
  if (r.sampai) k = k.lte("dihitung_pada", akhirHari(r.sampai));
  const { data } = await k.order("dihitung_pada", { ascending: false }).limit(r.dari || r.sampai ? 500 : 100);
  return (data ?? []).map((n) => ({
    id: n.id,
    nomor: n.nomor,
    status: n.status,
    total: n.total_tagihan,
    pada: n.dihitung_pada,
    pihak: peran === "umkm" ? n.kemitraan.toko?.nama ?? n.kemitraan.toko_mandiri?.nama ?? "Toko" : n.kemitraan.umkm?.nama_usaha ?? "UMKM",
  }));
}

export async function riwayatPembayaran(peran: Peran, r: RentangRiwayat = {}) {
  const pengguna = await wajibPeran(peran);
  const db = await buatKlienServer();
  let k = db.from("pembayaran")
    .select("id,metode,status,jumlah,ditandai_pada,nota!inner(id,nomor,kemitraan!inner(umkm_id,toko_id,toko(nama),toko_mandiri(nama),umkm(nama_usaha)))")
    .eq(peran === "umkm" ? "nota.kemitraan.umkm_id" : "nota.kemitraan.toko_id", pengguna.id);
  if (r.dari) k = k.gte("ditandai_pada", awalHari(r.dari));
  if (r.sampai) k = k.lte("ditandai_pada", akhirHari(r.sampai));
  const { data } = await k.order("ditandai_pada", { ascending: false }).limit(r.dari || r.sampai ? 500 : 100);
  return (data ?? []).map((p) => ({
    id: p.id,
    notaId: p.nota.id,
    nomor: p.nota.nomor,
    metode: p.metode,
    status: p.status,
    jumlah: p.jumlah,
    pada: p.ditandai_pada,
    pihak: peran === "umkm" ? p.nota.kemitraan.toko?.nama ?? p.nota.kemitraan.toko_mandiri?.nama ?? "Toko" : p.nota.kemitraan.umkm?.nama_usaha ?? "UMKM",
  }));
}

export async function riwayatBiaya(r: RentangRiwayat = {}) {
  const pengguna = await wajibPeran("umkm");
  const db = await buatKlienServer();
  let k = db.from("pengeluaran").select("id,tanggal,kategori,jumlah,catatan").eq("pemilik_id", pengguna.id);
  if (r.dari) k = k.gte("tanggal", r.dari);
  if (r.sampai) k = k.lte("tanggal", r.sampai);
  const { data } = await k.order("tanggal", { ascending: false }).limit(500);
  return data ?? [];
}
