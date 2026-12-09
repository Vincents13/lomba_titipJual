import { z } from "zod";
import { angkaDariTeks, koordinatDariTeks, normalisasiNoWa } from "@/lib/format/angka";
import { JENIS_JATUH_TEMPO } from "./format";

// Form kontrak (pengajuan dan usul perubahan). Database memeriksa ulang semua aturan di
// fungsi tulis_versi_kontrak, jadi skema ini untuk pesan yang ramah di form.
//
// Nama isian:
//   produk                 checkbox, nilainya id produk (boleh banyak)
//   hargaJual.<id>         harga jual produk itu
//   hargaSetor.<id>        harga setor produk itu
//   jenisJatuhTempo, jatuhTempoHari, jatuhTempoTanggal, aturanRetur, catatan, pesan

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const HARGA_MAKS = 10_000_000;

export function adalahUuid(nilai: unknown): nilai is string {
  return typeof nilai === "string" && UUID.test(nilai);
}

export type ItemKontrak = { produk_id: string; harga_jual: number; harga_setor: number };

// Pesan galat untuk satu baris harga, atau null bila benar. Dipakai juga di browser.
export function periksaHarga(hargaJual: number | undefined, hargaSetor: number | undefined): string | null {
  if (!hargaJual || !hargaSetor) return "Isi harga jual dan harga setor.";
  if (hargaJual > HARGA_MAKS || hargaSetor > HARGA_MAKS) return "Harga terlalu besar.";
  if (hargaSetor > hargaJual) return "Harga setor tidak boleh lebih besar dari harga jual.";
  return null;
}

// Membaca produk terpilih beserta harganya. Galat berkunci "produk" atau "harga.<id>".
export function bacaItemKontrak(formData: FormData) {
  const galat: Record<string, string> = {};
  const ids = [...new Set(formData.getAll("produk").filter(adalahUuid))];
  if (ids.length === 0) galat.produk = "Pilih minimal satu produk.";
  if (ids.length > 30) galat.produk = "Satu kontrak paling banyak berisi 30 produk.";

  const item: ItemKontrak[] = [];
  for (const id of ids) {
    const hargaJual = angkaDariTeks(formData.get(`hargaJual.${id}`));
    const hargaSetor = angkaDariTeks(formData.get(`hargaSetor.${id}`));
    const masalah = periksaHarga(hargaJual, hargaSetor);
    if (masalah) galat[`harga.${id}`] = masalah;
    else item.push({ produk_id: id, harga_jual: hargaJual!, harga_setor: hargaSetor! });
  }
  return { item, galat };
}

function teksOpsional(max: number, pesan: string) {
  return z
    .string()
    .trim()
    .max(max, { error: pesan })
    .optional()
    .transform((v) => (v ? v : undefined));
}

const angkaOpsional = z.preprocess(angkaDariTeks, z.number().int().optional());

export const skemaKetentuanKontrak = z
  .object({
    jenisJatuhTempo: z.enum(JENIS_JATUH_TEMPO, { error: "Pilih kapan toko membayar." }),
    jatuhTempoHari: angkaOpsional,
    jatuhTempoTanggal: angkaOpsional,
    aturanRetur: z
      .string({ error: "Tulis aturan retur." })
      .trim()
      .min(1, { error: "Tulis aturan retur." })
      .max(1000, { error: "Aturan retur maksimal 1.000 huruf." }),
    catatan: teksOpsional(1000, "Catatan maksimal 1.000 huruf."),
    pesan: teksOpsional(2000, "Pesan maksimal 2.000 huruf."),
  })
  .superRefine((d, ctx) => {
    const hari = d.jatuhTempoHari;
    const tanggal = d.jatuhTempoTanggal;
    if (d.jenisJatuhTempo === "h_plus" && (hari === undefined || hari < 1 || hari > 90)) {
      ctx.addIssue({ code: "custom", path: ["jatuhTempo"], message: "Isi jumlah hari antara 1 dan 90." });
    }
    if (d.jenisJatuhTempo === "tanggal_tetap" && (tanggal === undefined || tanggal < 1 || tanggal > 28)) {
      ctx.addIssue({ code: "custom", path: ["jatuhTempo"], message: "Pilih tanggal antara 1 dan 28." });
    }
  });

export type KetentuanKontrak = z.infer<typeof skemaKetentuanKontrak>;

// Data toko mandiri (toko langganan tanpa akun yang dicatat UMKM). Nomor WA opsional;
// bila diisi, dirapikan ke format 62xxx untuk tautan WhatsApp nota.
export const skemaTokoMandiri = z.object({
  namaToko: z
    .string({ error: "Nama toko wajib diisi." })
    .trim()
    .min(2, { error: "Nama toko minimal 2 huruf." })
    .max(80, { error: "Nama toko maksimal 80 huruf." }),
  namaPemilik: teksOpsional(80, "Nama pemilik maksimal 80 huruf."),
  noWa: z
    .string()
    .optional()
    .transform((v) => (v ? normalisasiNoWa(v) : undefined))
    .pipe(
      z
        .string()
        .regex(/^62[0-9]{8,13}$/, { error: "Nomor WhatsApp tidak valid, contoh 081234567890." })
        .optional(),
    ),
  alamat: teksOpsional(300, "Alamat maksimal 300 huruf."),
  catatanToko: teksOpsional(1000, "Catatan toko maksimal 1000 huruf."),
  lat: z.preprocess(koordinatDariTeks, z.number().min(-90).max(90).optional()),
  lng: z.preprocess(koordinatDariTeks, z.number().min(-180).max(180).optional()),
});
export type DataTokoMandiri = z.infer<typeof skemaTokoMandiri>;
export const KOLOM_TOKO_MANDIRI = ["namaToko", "namaPemilik", "noWa", "alamat", "catatanToko", "lat", "lng"] as const;
