import "server-only";
import {
  rekapTepatWaktu,
  untungPerkiraan,
  type KinerjaToko,
  type NotaSetor,
} from "@/lib/mitra/kinerja";
import { keTanggalWib, statusTampil, tambahHari, type BarisNota, type StatusNota } from "@/lib/nota";
import { wajibPeran } from "@/server/auth/sesi";
import { buatKlienServer } from "@/server/supabase/server";

// Halaman Mitra saya: kinerja tiap kemitraan milik UMKM (toko terdaftar dan toko mandiri, aktif
// dan berakhir). Semua dibaca dengan sesi UMKM; RLS membatasi ke data miliknya, termasuk
// produk_biaya (modal) yang hanya bisa dibaca pemilik produk.

export const PERIODE_MITRA = ["30", "90", "semua"] as const;
export type PeriodeMitra = (typeof PERIODE_MITRA)[number];

export function adalahPeriodeMitra(nilai: unknown): nilai is PeriodeMitra {
  return typeof nilai === "string" && (PERIODE_MITRA as readonly string[]).includes(nilai);
}

// Ambil seluruh baris yang diizinkan RLS, bukan hanya 1000 baris pertama.
async function semua<T>(
  ambil: (awal: number, akhir: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const hasil: T[] = [];
  const ukuran = 500;
  for (let awal = 0; ; awal += ukuran) {
    const { data, error } = await ambil(awal, awal + ukuran - 1);
    if (error || !data) throw new Error("Data mitra gagal dimuat.");
    hasil.push(...data);
    if (data.length < ukuran) return hasil;
  }
}

// Nota yang sudah dikonfirmasi toko: dipakai untuk semua angka laku, setoran, dan untung.
const BELUM_DIKONFIRMASI: readonly StatusNota[] = ["menunggu_konfirmasi", "disanggah"];

export type KinerjaMitra = {
  hariIni: string;
  // Ada nota terkonfirmasi di kemitraan mana pun, kapan pun. false → tampilan kosong.
  adaData: boolean;
  toko: KinerjaToko[];
};

export async function ambilKinerjaMitra(periode: PeriodeMitra): Promise<KinerjaMitra> {
  const pengguna = await wajibPeran("umkm");
  const db = await buatKlienServer();
  const hariIni = keTanggalWib(new Date());
  // "30 hari" = 30 tanggal WIB terakhir termasuk hari ini.
  const mulai = periode === "semua" ? null : tambahHari(hariIni, -(Number(periode) - 1));
  const dalamPeriode = (waktu: string) => mulai === null || keTanggalWib(waktu) >= mulai;

  const [kemitraan, surat, item, nota, baris, bayar, biaya] = await Promise.all([
    semua((a, b) =>
      db
        .from("kemitraan")
        .select(
          "id, status, toko_mandiri_id, toko:toko!kemitraan_toko_id_fkey(nama), mandiri:toko_mandiri!kemitraan_toko_mandiri_id_fkey(nama)",
        )
        .eq("umkm_id", pengguna.id)
        .in("status", ["aktif", "berakhir"])
        .order("id")
        .range(a, b),
    ),
    semua((a, b) => db.from("surat_titip").select("id, kemitraan_id, diantar_pada").order("id").range(a, b)),
    semua((a, b) => db.from("surat_titip_item").select("surat_titip_id, jumlah, sisa").order("id").range(a, b)),
    semua((a, b) =>
      db
        .from("nota")
        .select("id, kemitraan_id, status, versi_berlaku, total_tagihan, dihitung_pada, jatuh_tempo")
        .order("id")
        .range(a, b),
    ),
    // Semua versi; versi berlaku dipilih di bawah menurut nota.versi_berlaku.
    semua((a, b) =>
      db
        .from("nota_baris")
        .select(
          "id, surat_titip_item_id, produk_id, sisa_awal, sisa_akhir, retur, ditarik, laku, harga_jual, harga_setor, subtotal, versi:nota_versi!nota_baris_nota_versi_id_fkey(nota_id, versi)",
        )
        .order("id")
        .range(a, b),
    ),
    semua((a, b) =>
      db
        .from("pembayaran")
        .select("nota_id, ditandai_pada")
        .eq("status", "diterima")
        .order("ditandai_pada")
        .range(a, b),
    ),
    semua((a, b) => db.from("produk_biaya").select("produk_id, modal").order("produk_id").range(a, b)),
  ]);

  const modal: Record<string, number> = {};
  for (const b of biaya) modal[b.produk_id] = b.modal;

  // Pembayaran diterima paling awal per nota (urut ditandai_pada naik).
  const bayarPertama = new Map<string, string>();
  for (const p of bayar) if (!bayarPertama.has(p.nota_id)) bayarPertama.set(p.nota_id, p.ditandai_pada);

  const versiBerlaku = new Map(nota.map((n) => [n.id, n.versi_berlaku]));
  const barisPerNota = new Map<string, BarisNota[]>();
  for (const b of baris) {
    if (!b.versi || versiBerlaku.get(b.versi.nota_id) !== b.versi.versi) continue;
    const daftar = barisPerNota.get(b.versi.nota_id) ?? [];
    daftar.push({
      itemId: b.surat_titip_item_id,
      produkId: b.produk_id,
      sisaAwal: b.sisa_awal,
      retur: b.retur,
      ditarik: b.ditarik,
      laku: b.laku,
      sisaAkhir: b.sisa_akhir,
      hargaJual: b.harga_jual,
      hargaSetor: b.harga_setor,
      subtotal: Number(b.subtotal ?? 0),
    });
    barisPerNota.set(b.versi.nota_id, daftar);
  }

  let adaData = false;

  const toko = kemitraan.map((k): KinerjaToko => {
    const suratMilik = surat.filter((s) => s.kemitraan_id === k.id);
    const idSuratPeriode = new Set(suratMilik.filter((s) => dalamPeriode(s.diantar_pada)).map((s) => s.id));
    const idSuratMilik = new Set(suratMilik.map((s) => s.id));
    let diantar = 0;
    let diRak = 0;
    for (const i of item) {
      if (idSuratPeriode.has(i.surat_titip_id)) diantar += i.jumlah;
      if (idSuratMilik.has(i.surat_titip_id) && i.sisa > 0) diRak += i.sisa;
    }

    const notaMilik = nota.filter((n) => n.kemitraan_id === k.id);
    const terkonfirmasi = notaMilik.filter((n) => !BELUM_DIKONFIRMASI.includes(n.status));
    if (terkonfirmasi.length > 0) adaData = true;
    const notaPeriode = terkonfirmasi.filter((n) => dalamPeriode(n.dihitung_pada));
    const barisPeriode = notaPeriode.flatMap((n) => barisPerNota.get(n.id) ?? []);
    const { untung, tanpaModal } = untungPerkiraan(barisPeriode, modal);
    const belumLunas = notaPeriode.filter((n) => n.status !== "lunas");

    const setor: NotaSetor[] = notaPeriode.map((n) => ({
      status: n.status,
      jatuhTempo: n.jatuh_tempo,
      bayarPertama: bayarPertama.get(n.id) ?? null,
    }));

    const waktuKunjungan = [...suratMilik.map((s) => s.diantar_pada), ...notaMilik.map((n) => n.dihitung_pada)];
    const kunjunganTerakhir = waktuKunjungan.reduce<string | null>(
      (terbaru, w) => (terbaru === null || new Date(w) > new Date(terbaru) ? w : terbaru),
      null,
    );

    const mandiri = k.toko_mandiri_id !== null;
    return {
      kemitraanId: k.id,
      nama: k.toko?.nama ?? k.mandiri?.nama ?? "Toko",
      mandiri,
      berakhir: k.status === "berakhir",
      href: mandiri ? `/umkm/toko-mandiri/${k.id}` : `/umkm/kemitraan/${k.id}`,
      diantar,
      jumlahNota: notaPeriode.length,
      laku: barisPeriode.reduce((j, b) => j + b.laku, 0),
      retur: barisPeriode.reduce((j, b) => j + b.retur, 0),
      ditarik: barisPeriode.reduce((j, b) => j + b.ditarik, 0),
      setoran: barisPeriode.reduce((j, b) => j + b.subtotal, 0),
      untung,
      modalBelumDiisi: tanpaModal.length > 0,
      belumLunas: belumLunas.reduce((j, n) => j + Number(n.total_tagihan), 0),
      jumlahTerlambat: belumLunas.filter((n) => statusTampil(n.status, n.jatuh_tempo, hariIni) === "terlambat").length,
      tepatWaktu: rekapTepatWaktu(setor, hariIni),
      diRak,
      kunjunganTerakhir,
    };
  });

  return { hariIni, adaData, toko };
}
