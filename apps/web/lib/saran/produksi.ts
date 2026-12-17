// Saran produksi (SERAH-TERIMA alur L). Fungsi murni, diuji Vitest.
// Per toko: rata-rata laku pada hari yang sama dalam N minggu terakhir × (1 + cadangan), dibulatkan.
// Contoh: (18 + 22 + 20 + 24) ÷ 4 = 21, lalu 21 × 1,1 = 23,1 → 23.

import { hariIso, tambahHari } from "@/lib/titip/aturan";

export type KunjunganLalu = { tanggal: string; laku: number };

export function saranPerToko(
  riwayat: KunjunganLalu[],
  hariIni: string,
  opsi: { minggu?: number; cadanganPersen?: number } = {},
): number | null {
  const minggu = opsi.minggu ?? 4;
  const cadangan = opsi.cadanganPersen ?? 10;
  const awal = tambahHari(hariIni, -7 * minggu);
  const hari = hariIso(hariIni);
  const cocok = riwayat.filter((r) => r.tanggal >= awal && r.tanggal < hariIni && hariIso(r.tanggal) === hari);
  // Bila belum ada data di hari yang sama, pakai semua kunjungan dalam periode itu.
  const dipakai = cocok.length > 0 ? cocok : riwayat.filter((r) => r.tanggal >= awal && r.tanggal < hariIni);
  if (dipakai.length === 0) return null;
  const rata = dipakai.reduce((s, r) => s + r.laku, 0) / dipakai.length;
  return Math.round(rata * (1 + cadangan / 100));
}
