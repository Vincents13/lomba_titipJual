// Aturan titip alur v2 yang dipakai form (pratinjau) dan sama dengan database
// (privat.tulis_pengantaran, privat.tanggal_ambil, privat.isian_kunjungan).

// Harga jual dan harga setor ditetapkan UMKM di Produk saya, sama untuk semua toko. Komisi toko
// adalah syarat cocok: produk cocok bila harga setor <= harga jual x (100 - komisi) / 100
// (dibulatkan ke bawah). Contoh: jual Rp10.000, toko minta 20% → cocok bila setor <= Rp8.000.
export function hargaSetorMaks(hargaJual: number, komisiPersen: number): number {
  const komisi = Math.min(100, Math.max(0, komisiPersen));
  return Math.floor((hargaJual * (100 - komisi)) / 100);
}

// Bagian toko dalam persen dari harga jual, dibulatkan ke bawah (sama dengan database).
// Rp12.000 dan setor Rp9.600 → 20. Setor Rp9.700 → 19 (19,17%).
export function bagianTokoPersen(hargaJual: number, hargaSetor: number): number {
  if (hargaJual <= 0) return 0;
  return Math.max(0, Math.floor(((hargaJual - hargaSetor) * 100) / hargaJual));
}

// Apakah harga produk cocok dengan komisi minimal toko. Komisi kosong dianggap 0 (selalu cocok).
// Contoh: jual Rp12.000, setor Rp9.600 (memberi 20%). Toko minta 15% → cocok; minta 25% → tidak.
export function cocokKomisi(hargaJual: number, hargaSetor: number, komisiPersen: number | null): { cocok: boolean; beri: number } {
  return { cocok: hargaSetor <= hargaSetorMaks(hargaJual, komisiPersen ?? 0), beri: bagianTokoPersen(hargaJual, hargaSetor) };
}

// Masa titip = yang lebih pendek antara lama titip toko dan masa simpan produk.
export function masaTitipHari(lamaTitipToko: number | null | undefined, masaSimpan: number): number {
  return Math.max(1, Math.min(lamaTitipToko ?? masaSimpan, masaSimpan));
}

// Tanggal "YYYY-MM-DD" + n hari (tanpa zona waktu).
export function tambahHari(tanggal: string, hari: number): string {
  const [t, b, h] = tanggal.split("-").map(Number);
  const d = new Date(Date.UTC(t, b - 1, h + hari));
  return d.toISOString().slice(0, 10);
}

// Hari ISO: 1 Senin … 7 Minggu.
export function hariIso(tanggal: string): number {
  const [t, b, h] = tanggal.split("-").map(Number);
  const hari = new Date(Date.UTC(t, b - 1, h)).getUTCDay();
  return hari === 0 ? 7 : hari;
}

// Tanggal ambil sisa: mulai + hari, dimajukan ke hari buka terakhir sebelumnya bila toko tutup.
export function tanggalAmbil(mulai: string, hari: number, hariBuka?: number[] | null): string {
  let hasil = tambahHari(mulai, Math.max(1, hari));
  if (!hariBuka || hariBuka.length === 0) return hasil;
  while (hasil > mulai && !hariBuka.includes(hariIso(hasil))) {
    hasil = tambahHari(hasil, -1);
  }
  return hasil;
}

// Hasil kunjungan per produk: laku = diantar - kembali.
export function hitungKunjungan(diantar: number, kembali: number, hargaSetor: number) {
  const k = Math.min(Math.max(0, kembali), diantar);
  const laku = diantar - k;
  return {
    laku,
    persen: diantar > 0 ? Math.round((laku / diantar) * 100) : 0,
    tagihan: laku * hargaSetor,
  };
}

// Galat isian kunjungan dengan kalimat yang sama seperti database.
export function galatKunjungan(diantar: number, kembali: number, dibuang: number): string | null {
  if (!Number.isInteger(kembali) || kembali < 0 || kembali > diantar) {
    return `Jumlah kembali harus 0 sampai ${diantar}.`;
  }
  if (!Number.isInteger(dibuang) || dibuang < 0) return "Jumlah dibuang harus 0 atau lebih.";
  if (dibuang > kembali) return "Yang dibuang tidak boleh lebih dari yang kembali.";
  return null;
}

export const NAMA_HARI = ["", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"] as const;
export const NAMA_HARI_PENDEK = ["", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"] as const;

export type JadwalBayar = "tiap_kunjungan" | "mingguan";

export function teksJadwalBayar(jadwal: string | null | undefined, hari: number | null | undefined): string {
  if (jadwal === "mingguan" && hari && hari >= 1 && hari <= 7) return `Bayar tiap ${NAMA_HARI[hari]}`;
  return "Bayar tiap kunjungan";
}

// Jatuh tempo mingguan: hari bayar berikutnya pada atau setelah tanggal konfirmasi.
export function jatuhTempoMingguan(dikonfirmasi: string, hariBayar: number): string {
  const selisih = (hariBayar - hariIso(dikonfirmasi) + 7) % 7;
  return tambahHari(dikonfirmasi, selisih);
}

// Ringkasan hari buka: [1..7] → "Setiap hari", [1..6] → "Sen–Sab".
export function teksHariBuka(hari: number[] | null | undefined): string {
  const h = [...new Set(hari ?? [])].filter((x) => x >= 1 && x <= 7).sort((a, b) => a - b);
  if (h.length === 0 || h.length === 7) return "Setiap hari";
  const berurutan = h.every((x, i) => i === 0 || x === h[i - 1] + 1);
  if (berurutan && h.length > 2) return `${NAMA_HARI_PENDEK[h[0]]}–${NAMA_HARI_PENDEK[h[h.length - 1]]}`;
  return h.map((x) => NAMA_HARI_PENDEK[x]).join(", ");
}
