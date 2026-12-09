// Teks dan rumus tampilan kemitraan dan kontrak. Dipakai halaman UMKM dan toko.
// Aturan yang mengikat (siapa boleh menyetujui, versi mana yang berlaku) dijaga database.

import { rupiah } from "@/lib/format/angka";

export const JENIS_JATUH_TEMPO = ["saat_kunjungan", "h_plus", "tanggal_tetap"] as const;
export type JenisJatuhTempo = (typeof JENIS_JATUH_TEMPO)[number];

export const LABEL_JENIS_JATUH_TEMPO: Record<JenisJatuhTempo, string> = {
  saat_kunjungan: "Saat kunjungan",
  h_plus: "H+X hari",
  tanggal_tetap: "Tanggal tetap",
};

export type StatusKemitraan = "diajukan" | "aktif" | "ditolak" | "berakhir";
export type StatusVersi = "disetujui" | "ditolak" | "digantikan" | "menunggu";

// "Bayar saat kunjungan", "H+7 setelah nota terbit", "Setiap tanggal 25".
export function teksJatuhTempo(jenis: JenisJatuhTempo, hari: number | null, tanggal: number | null): string {
  if (jenis === "h_plus") return `H+${hari ?? "?"} setelah nota terbit`;
  if (jenis === "tanggal_tetap") return `Setiap tanggal ${tanggal ?? "?"}`;
  return "Bayar saat kunjungan";
}

// Harga jual Rp12.000 dan harga setor Rp9.600 → bagian toko Rp2.400 (20%).
export function bagianToko(hargaJual: number, hargaSetor: number) {
  const selisih = hargaJual - hargaSetor;
  const persen = hargaJual > 0 ? Math.round((selisih / hargaJual) * 100) : 0;
  return { selisih, persen, teks: `${rupiah(selisih)} (${persen}%)` };
}

// Pengajuan yang berakhir tanpa pernah punya versi berlaku adalah pengajuan yang dibatalkan.
export function labelStatusKemitraan(status: StatusKemitraan, pernahAktif: boolean): string {
  if (status === "diajukan") return "Diajukan";
  if (status === "aktif") return "Aktif";
  if (status === "ditolak") return "Ditolak";
  return pernahAktif ? "Berakhir" : "Dibatalkan";
}

export const LABEL_STATUS_VERSI: Record<StatusVersi, string> = {
  disetujui: "Disetujui",
  ditolak: "Ditolak",
  digantikan: "Digantikan",
  menunggu: "Menunggu persetujuan",
};

// Tahap dari sudut pandang pengguna yang sedang membuka halaman.
export type Tahap = "perlu_tindakan" | "menunggu_pihak_lain" | "aktif" | "selesai";

export function tahapKemitraan(
  status: StatusKemitraan,
  pengusulVersiMenunggu: string | null,
  penggunaId: string,
): Tahap {
  if (status === "ditolak" || status === "berakhir") return "selesai";
  if (pengusulVersiMenunggu) {
    return pengusulVersiMenunggu === penggunaId ? "menunggu_pihak_lain" : "perlu_tindakan";
  }
  return status === "aktif" ? "aktif" : "menunggu_pihak_lain";
}

export const JUDUL_TAHAP: Record<Tahap, string> = {
  perlu_tindakan: "Perlu jawabanmu",
  menunggu_pihak_lain: "Menunggu jawaban",
  aktif: "Aktif",
  selesai: "Riwayat",
};
