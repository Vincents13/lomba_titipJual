// Akuntansi sederhana alur v2 (SERAH-TERIMA aturan 14 dan 15). Fungsi murni, diuji Vitest.

// Satu baris barang dari kunjungan terkonfirmasi.
export type BarisKunjungan = {
  produkId: string;
  produk: string;
  tokoKey: string;
  toko: string;
  // Barang yang selesai dihitung pada kunjungan ini: laku + dibawa pulang + dibuang (data lama).
  // Barang yang masih di rak belum dihitung, supaya tidak terhitung dua kali di kunjungan berikutnya.
  selesai: number;
  laku: number;
  dibuang: number;
  hargaJual: number;
  hargaSetor: number;
  // Modal per unit (hanya UMKM); null bila belum diisi.
  modal: number | null;
};

export type RingkasPer = {
  key: string;
  nama: string;
  selesai: number;
  laku: number;
  persen: number;
  pendapatan: number;
  laba: number;
};

export type LaporanUmkm = {
  pendapatan: number;
  hpp: number;
  labaKotor: number;
  rugiDibuang: number;
  pengeluaran: number;
  labaBersih: number;
  selesai: number;
  laku: number;
  persenLaku: number;
  modalKosong: boolean;
  perProduk: RingkasPer[];
  perToko: RingkasPer[];
};

// Persen laku = laku ÷ barang yang selesai dihitung. Contoh: 31 Keripik di rak, laku 19, 12 masih
// di rak → 19 dari 19 selesai (100%), bukan 19 dari 31. Sisa 12 ikut dihitung di kunjungan berikutnya.
export function selesaiDihitung(b: { laku: number; retur: number; ditarik: number }) {
  return b.laku + b.retur + b.ditarik;
}

function persen(laku: number, selesai: number) {
  return selesai > 0 ? Math.round((laku / selesai) * 100) : 0;
}

function kelompok(baris: BarisKunjungan[], kunci: (b: BarisKunjungan) => [string, string]): RingkasPer[] {
  const peta = new Map<string, RingkasPer>();
  for (const b of baris) {
    const [key, nama] = kunci(b);
    const r = peta.get(key) ?? { key, nama, selesai: 0, laku: 0, persen: 0, pendapatan: 0, laba: 0 };
    r.selesai += b.selesai;
    r.laku += b.laku;
    r.pendapatan += b.laku * b.hargaSetor;
    r.laba += b.laku * b.hargaSetor - b.laku * (b.modal ?? 0) - b.dibuang * (b.modal ?? 0);
    peta.set(key, r);
  }
  return [...peta.values()]
    .map((r) => ({ ...r, persen: persen(r.laku, r.selesai) }))
    .sort((a, b) => b.pendapatan - a.pendapatan || a.nama.localeCompare(b.nama));
}

// Pendapatan = Σ laku × harga setor. HPP = Σ laku × modal. Rugi dibuang = Σ dibuang × modal.
// Laba bersih = pendapatan − HPP − rugi dibuang − pengeluaran.
export function laporanUmkm(baris: BarisKunjungan[], pengeluaran: number): LaporanUmkm {
  let pendapatan = 0, hpp = 0, rugiDibuang = 0, selesai = 0, laku = 0;
  let modalKosong = false;
  for (const b of baris) {
    pendapatan += b.laku * b.hargaSetor;
    if (b.modal === null) modalKosong = true;
    hpp += b.laku * (b.modal ?? 0);
    rugiDibuang += b.dibuang * (b.modal ?? 0);
    selesai += b.selesai;
    laku += b.laku;
  }
  const labaKotor = pendapatan - hpp;
  return {
    pendapatan,
    hpp,
    labaKotor,
    rugiDibuang,
    pengeluaran,
    labaBersih: labaKotor - rugiDibuang - pengeluaran,
    selesai,
    laku,
    persenLaku: persen(laku, selesai),
    modalKosong,
    perProduk: kelompok(baris, (b) => [b.produkId, b.produk]),
    perToko: kelompok(baris, (b) => [b.tokoKey, b.toko]),
  };
}

export type LaporanToko = {
  penjualan: number;
  wajibSetor: number;
  labaTitipan: number;
  pengeluaran: number;
  labaBersih: number;
  selesai: number;
  laku: number;
  persenLaku: number;
  perProduk: Array<RingkasPer & { bagianToko: number; umkm: string }>;
};

// Toko: penjualan titipan = Σ laku × harga jual; wajib setor = Σ laku × harga setor;
// laba titipan = selisihnya. Harga jual dari UMKM dipakai apa adanya (usulan sementara no. 6).
export function laporanToko(baris: Array<BarisKunjungan & { umkm: string }>, pengeluaran: number): LaporanToko {
  let penjualan = 0, wajibSetor = 0, selesai = 0, laku = 0;
  const peta = new Map<string, RingkasPer & { bagianToko: number; umkm: string }>();
  for (const b of baris) {
    penjualan += b.laku * b.hargaJual;
    wajibSetor += b.laku * b.hargaSetor;
    selesai += b.selesai;
    laku += b.laku;
    const r = peta.get(b.produkId) ?? {
      key: b.produkId, nama: b.produk, umkm: b.umkm, selesai: 0, laku: 0, persen: 0, pendapatan: 0, laba: 0, bagianToko: 0,
    };
    r.selesai += b.selesai;
    r.laku += b.laku;
    r.pendapatan += b.laku * b.hargaJual;
    r.bagianToko += b.laku * (b.hargaJual - b.hargaSetor);
    peta.set(b.produkId, r);
  }
  const labaTitipan = penjualan - wajibSetor;
  return {
    penjualan,
    wajibSetor,
    labaTitipan,
    pengeluaran,
    labaBersih: labaTitipan - pengeluaran,
    selesai,
    laku,
    persenLaku: persen(laku, selesai),
    perProduk: [...peta.values()]
      .map((r) => ({ ...r, persen: persen(r.laku, r.selesai), laba: r.bagianToko }))
      .sort((a, b) => b.laku - a.laku || a.nama.localeCompare(b.nama)),
  };
}

export type Periode = "minggu" | "bulan" | "bulan_lalu";

export const LABEL_PERIODE: Record<Periode, string> = {
  minggu: "Minggu ini",
  bulan: "Bulan ini",
  bulan_lalu: "Bulan lalu",
};

// Tanggal dari URL (YYYY-MM-DD) yang benar-benar ada di kalender, atau undefined.
export function tanggalSah(v: unknown): string | undefined {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return undefined;
  const [t, b, h] = v.split("-").map(Number);
  const d = new Date(Date.UTC(t, b - 1, h));
  return d.getUTCFullYear() === t && d.getUTCMonth() === b - 1 && d.getUTCDate() === h ? v : undefined;
}

const HARI_MS = 86_400_000;
export const RENTANG_MAKS_HARI = 366;

// Rentang pilihan pengguna (dari–sampai). Tanggal tertukar dibalik, tanggal masa depan dipotong ke
// hari ini, dan panjangnya paling banyak 366 hari dihitung mundur dari tanggal akhir.
// Contoh: dari 2026-12-20, sampai 2026-12-01, hari ini 2026-12-15 → 2026-12-01 s.d. 2026-12-15.
export function rentangKustom(dari: unknown, sampai: unknown, hariIni: string): { awal: string; akhir: string } | null {
  const a = tanggalSah(dari);
  const b = tanggalSah(sampai);
  if (!a || !b) return null;
  let [awal, akhir] = a <= b ? [a, b] : [b, a];
  if (akhir > hariIni) akhir = hariIni;
  if (awal > akhir) awal = akhir;
  const batas = new Date(Date.parse(`${akhir}T00:00:00Z`) - (RENTANG_MAKS_HARI - 1) * HARI_MS).toISOString().slice(0, 10);
  if (awal < batas) awal = batas;
  return { awal, akhir };
}

// Periode laporan dari URL: rentang kustom bila dari & sampai sah, selain itu periode cepat.
export function bacaRentangLaporan(sp: { periode?: string; dari?: string; sampai?: string }, hariIni: string): { periode: Periode | "kustom"; awal: string; akhir: string } {
  const k = rentangKustom(sp.dari, sp.sampai, hariIni);
  if (k) return { periode: "kustom", ...k };
  const p: Periode = sp.periode && sp.periode in LABEL_PERIODE ? (sp.periode as Periode) : "bulan";
  return { periode: p, ...rentangPeriode(p, hariIni) };
}

// Rentang tanggal WIB [awal, akhir] inklusif untuk periode laporan. Minggu mulai Senin.
export function rentangPeriode(periode: Periode, hariIni: string): { awal: string; akhir: string } {
  const [t, b, h] = hariIni.split("-").map(Number);
  const d = new Date(Date.UTC(t, b - 1, h));
  const iso = (x: Date) => x.toISOString().slice(0, 10);
  if (periode === "minggu") {
    const hariKe = d.getUTCDay() === 0 ? 7 : d.getUTCDay();
    const awal = new Date(Date.UTC(t, b - 1, h - (hariKe - 1)));
    return { awal: iso(awal), akhir: hariIni };
  }
  if (periode === "bulan") return { awal: iso(new Date(Date.UTC(t, b - 1, 1))), akhir: hariIni };
  return { awal: iso(new Date(Date.UTC(t, b - 2, 1))), akhir: iso(new Date(Date.UTC(t, b - 1, 0))) };
}

export const KATEGORI_PENGELUARAN = {
  transport: "Bensin/transport",
  kemasan: "Kemasan",
  bahan: "Bahan",
  lainnya: "Lainnya",
} as const;
export type KategoriPengeluaran = keyof typeof KATEGORI_PENGELUARAN;
