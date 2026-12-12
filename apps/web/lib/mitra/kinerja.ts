// Rumus kinerja per toko untuk halaman Mitra saya (UMKM). Fungsi murni tanpa akses data.
// Tingkat laku dan setor tepat waktu memakai rumus yang sama dengan reputasi_ringkas
// (migrasi 20261209033000_label_reputasi.sql).
import { hitungUntung, keTanggalWib, type BarisNota, type ModalPerProduk, type StatusNota, type TanggalWib } from "@/lib/nota";

// laku / (laku + retur + ditarik); null bila penyebut 0.
export function tingkatLaku(laku: number, retur: number, ditarik: number): number | null {
  const keluar = laku + retur + ditarik;
  return keluar === 0 ? null : laku / keluar;
}

export interface UntungPerkiraan {
  // Σ laku × (harga setor − modal saat ini), hanya dari produk yang modalnya terisi.
  untung: number;
  // Produk yang dilewati karena modalnya belum diisi (urut, tanpa duplikat).
  tanpaModal: string[];
}

// Produk tanpa modal dilewati, bukan dianggap modal 0, agar untung tidak terlihat lebih besar.
export function untungPerkiraan(baris: readonly BarisNota[], modal: ModalPerProduk): UntungPerkiraan {
  const ada = baris.filter((b) => Object.hasOwn(modal, b.produkId));
  const tanpaModal = [...new Set(baris.filter((b) => !Object.hasOwn(modal, b.produkId)).map((b) => b.produkId))].sort();
  return { untung: hitungUntung(ada, modal).untungTerjual, tanpaModal };
}

export interface NotaSetor {
  status: StatusNota;
  jatuhTempo: TanggalWib | null;
  // Waktu pembayaran berstatus diterima yang paling awal (pembayaran.ditandai_pada), atau null.
  bayarPertama: string | null;
}

// Status yang dihitung reputasi: nota bermasalah tidak ikut.
const STATUS_SETOR: readonly StatusNota[] = ["belum_dibayar", "dibayar_menurut_toko", "lunas"];

// true = tepat waktu, false = tidak tepat, null = tidak dihitung.
// Sudah dibayar: tepat bila tanggal WIB bayar <= jatuh tempo. Belum dibayar dan jatuh tempo
// sudah lewat: tidak tepat. Belum jatuh tempo atau belum dikonfirmasi: tidak dihitung.
export function setorTepatWaktu(nota: NotaSetor, hariIni: TanggalWib): boolean | null {
  if (!STATUS_SETOR.includes(nota.status) || nota.jatuhTempo === null) return null;
  if (nota.bayarPertama !== null) return keTanggalWib(nota.bayarPertama) <= nota.jatuhTempo;
  if (nota.status === "belum_dibayar" && nota.jatuhTempo < hariIni) return false;
  return null;
}

export interface TepatWaktu {
  tepat: number;
  dihitung: number;
}

export function rekapTepatWaktu(nota: readonly NotaSetor[], hariIni: TanggalWib): TepatWaktu {
  let tepat = 0;
  let dihitung = 0;
  for (const n of nota) {
    const hasil = setorTepatWaktu(n, hariIni);
    if (hasil === null) continue;
    dihitung += 1;
    if (hasil) tepat += 1;
  }
  return { tepat, dihitung };
}

export interface KinerjaToko {
  kemitraanId: string;
  nama: string;
  mandiri: boolean;
  berakhir: boolean;
  href: string;
  diantar: number;
  jumlahNota: number;
  laku: number;
  retur: number;
  ditarik: number;
  setoran: number;
  untung: number;
  modalBelumDiisi: boolean;
  belumLunas: number;
  jumlahTerlambat: number;
  tepatWaktu: TepatWaktu;
  diRak: number;
  kunjunganTerakhir: string | null;
}

export const URUT_MITRA = ["untung", "laku", "belum_lunas"] as const;
export type UrutMitra = (typeof URUT_MITRA)[number];

export function adalahUrutMitra(nilai: unknown): nilai is UrutMitra {
  return typeof nilai === "string" && (URUT_MITRA as readonly string[]).includes(nilai);
}

// Urutan menurun; tingkat laku kosong di akhir; seri diurutkan nama toko.
export function urutkanKinerja(daftar: readonly KinerjaToko[], urut: UrutMitra): KinerjaToko[] {
  const nilai = (k: KinerjaToko): number => {
    switch (urut) {
      case "untung":
        return k.untung;
      case "laku":
        return tingkatLaku(k.laku, k.retur, k.ditarik) ?? -1;
      case "belum_lunas":
        return k.belumLunas;
    }
  };
  return [...daftar].sort((x, y) => nilai(y) - nilai(x) || x.nama.localeCompare(y.nama, "id"));
}

export interface RingkasanMitra {
  untung: number;
  laku: number;
  keluar: number;
  belumLunas: number;
  jumlahTerlambat: number;
}

export function ringkasKinerja(daftar: readonly KinerjaToko[]): RingkasanMitra {
  const r: RingkasanMitra = { untung: 0, laku: 0, keluar: 0, belumLunas: 0, jumlahTerlambat: 0 };
  for (const k of daftar) {
    r.untung += k.untung;
    r.laku += k.laku;
    r.keluar += k.laku + k.retur + k.ditarik;
    r.belumLunas += k.belumLunas;
    r.jumlahTerlambat += k.jumlahTerlambat;
  }
  return r;
}
