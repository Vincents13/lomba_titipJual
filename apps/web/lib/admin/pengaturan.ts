// Daftar pengaturan yang dapat diubah dari panel admin. Batas angka sama dengan
// validasi public.ubah_pengaturan (supabase/migrations/20261209160000_panel_admin.sql);
// database tetap memeriksa ulang, jadi daftar ini hanya untuk tampilan dan pesan cepat.
import { rupiah } from "@/lib/format/angka";
import { LABEL_LAMA_USAHA, LAMA_USAHA } from "@/lib/profil/pilihan";

type Dasar = { kunci: string; judul: string };

export type DefinisiPengaturan =
  | (Dasar & { jenis: "angka"; satuan: string; min: number; maks: number })
  | (Dasar & { jenis: "daftarHari" })
  | (Dasar & { jenis: "pilihan"; pilihan: ReadonlyArray<readonly [string, string]> })
  | (Dasar & { jenis: "teks" });

export const KELOMPOK_PENGATURAN: Array<{ judul: string; isi: DefinisiPengaturan[] }> = [
  {
    judul: "Nota dan pembayaran",
    isi: [
      { kunci: "lunas_otomatis_hari", judul: "Lunas otomatis setelah", jenis: "angka", satuan: "hari", min: 2, maks: 60 },
      { kunci: "pengingat_lunas_hari", judul: "Pengingat konfirmasi uang pada hari ke-", jenis: "daftarHari" },
      { kunci: "jatuh_tempo_pengingat_hari", judul: "Pengingat jatuh tempo", jenis: "angka", satuan: "hari sebelumnya", min: 0, maks: 14 },
      { kunci: "tautan_nota_berlaku_hari", judul: "Tautan nota WA berlaku", jenis: "angka", satuan: "hari", min: 1, maks: 365 },
      { kunci: "kedaluwarsa_peringatan_hari", judul: "Peringatan kedaluwarsa", jenis: "angka", satuan: "hari sebelumnya", min: 0, maks: 30 },
    ],
  },
  {
    judul: "Label Sedang Merintis",
    isi: [
      { kunci: "label_lama_usaha", judul: "Lama usaha yang memenuhi (akun lama)", jenis: "pilihan", pilihan: LAMA_USAHA.map((k) => [k, LABEL_LAMA_USAHA[k]] as const) },
      // Rumus label v2 memakai pendapatan tercatat 30 hari (label_omzet_maks), bukan rentang omzet isian daftar.
      { kunci: "label_omzet_maks", judul: "Pendapatan 30 hari paling banyak", jenis: "angka", satuan: "rupiah", min: 1_000_000, maks: 1_000_000_000 },
      { kunci: "label_toko_aktif_kurang_dari", judul: "Toko aktif kurang dari", jenis: "angka", satuan: "toko", min: 1, maks: 100 },
      { kunci: "label_syarat_minimal", judul: "Syarat yang harus terpenuhi", jenis: "angka", satuan: "dari 3", min: 1, maks: 3 },
      { kunci: "label_masa_hari", judul: "Label berlaku", jenis: "angka", satuan: "hari", min: 1, maks: 365 },
    ],
  },
  {
    judul: "Reputasi",
    isi: [
      { kunci: "reputasi_periode_hari", judul: "Dihitung dari", jenis: "angka", satuan: "hari terakhir", min: 7, maks: 730 },
      { kunci: "reputasi_minimal_nota", judul: "Tampil setelah", jenis: "angka", satuan: "nota", min: 1, maks: 100 },
      { kunci: "toko_aktif_hari", judul: "Toko dianggap aktif bila ada transaksi dalam", jenis: "angka", satuan: "hari", min: 1, maks: 365 },
    ],
  },
  {
    judul: "Lokasi kunjungan",
    isi: [
      { kunci: "gps_radius_m", judul: "Sesuai lokasi bila dalam", jenis: "angka", satuan: "meter dari pin", min: 10, maks: 5000 },
      { kunci: "gps_akurasi_maks_m", judul: "Akurasi GPS paling buruk", jenis: "angka", satuan: "meter", min: 5, maks: 1000 },
    ],
  },
];

const SEMUA = new Map(KELOMPOK_PENGATURAN.flatMap((k) => k.isi).map((d) => [d.kunci, d]));

export function definisiPengaturan(kunci: string): DefinisiPengaturan | null {
  return SEMUA.get(kunci) ?? null;
}

// Nilai tersimpan ditampilkan sebagai teks isian form.
export function teksNilai(def: DefinisiPengaturan, nilai: unknown): string {
  if (def.jenis === "daftarHari" && Array.isArray(nilai)) return nilai.join(", ");
  if (def.jenis === "teks" || def.jenis === "angka") return String(nilai ?? "");
  return "";
}

export function ringkasNilai(def: DefinisiPengaturan, nilai: unknown): string {
  if (def.jenis === "angka") return def.satuan === "rupiah" ? rupiah(Number(nilai)) : `${nilai} ${def.satuan}`;
  if (def.jenis === "daftarHari" && Array.isArray(nilai)) return `hari ke-${nilai.join(" dan ")}`;
  if (def.jenis === "pilihan" && Array.isArray(nilai)) {
    const label = new Map(def.pilihan);
    return nilai.map((n) => label.get(String(n)) ?? String(n)).join(", ");
  }
  return String(nilai ?? "");
}

export type HasilBaca = { ok: true; nilai: unknown } | { ok: false; galat: string };

// Membaca isian form menjadi nilai JSON untuk public.ubah_pengaturan.
export function bacaNilai(def: DefinisiPengaturan, form: FormData): HasilBaca {
  if (def.jenis === "angka") {
    const teks = String(form.get("nilai") ?? "").trim();
    if (!/^\d+$/.test(teks)) return { ok: false, galat: "Isi dengan angka bulat." };
    const angka = Number(teks);
    if (angka < def.min || angka > def.maks) return { ok: false, galat: `Isi angka ${def.min}–${def.maks}.` };
    return { ok: true, nilai: angka };
  }
  if (def.jenis === "daftarHari") {
    const bagian = String(form.get("nilai") ?? "")
      .split(/[,\s]+/)
      .filter(Boolean);
    if (!bagian.length || bagian.some((b) => !/^\d+$/.test(b))) {
      return { ok: false, galat: "Tulis angka hari dipisah koma, misalnya 3, 6." };
    }
    return { ok: true, nilai: bagian.map(Number) };
  }
  if (def.jenis === "pilihan") {
    const dikenal = new Set(def.pilihan.map(([k]) => k));
    const dipilih = form.getAll("nilai").map(String).filter((n) => dikenal.has(n));
    if (!dipilih.length) return { ok: false, galat: "Pilih minimal satu." };
    return { ok: true, nilai: dipilih };
  }
  const teks = String(form.get("nilai") ?? "").trim();
  if (teks.length < 5 || teks.length > 1000) return { ok: false, galat: "Isi 5–1000 huruf." };
  return { ok: true, nilai: teks };
}
