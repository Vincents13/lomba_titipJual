import { z } from "zod";
import { normalisasiNoWa } from "@/lib/format/angka";

// Skema validasi form auth, dipakai Server Action dan dapat dipakai form di browser.
// Aturan kata sandi di sini sama dengan supabase/config.toml (minimal 8, huruf dan angka),
// sehingga pengguna mendapat pesan yang jelas sebelum permintaan sampai ke Supabase.

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "Masukkan email yang valid, contoh nama@email.com." }));

// Batas 72 karakter mengikuti batas bcrypt, algoritma hash kata sandi di Supabase Auth.
export const kataSandiBaru = z
  .string()
  .min(8, { error: "Kata sandi minimal 8 karakter." })
  .max(72, { error: "Kata sandi maksimal 72 karakter." })
  .regex(/[A-Za-z]/, { error: "Kata sandi harus berisi huruf." })
  .regex(/[0-9]/, { error: "Kata sandi harus berisi angka." });

export const skemaMasuk = z.object({
  email,
  kataSandi: z.string().min(1, { error: "Masukkan kata sandi." }).max(72),
});

export const skemaDaftar = z.object({
  nama: z
    .string()
    .trim()
    .min(2, { error: "Nama minimal 2 huruf." })
    .max(80, { error: "Nama maksimal 80 huruf." }),
  noWa: z
    .string()
    .transform(normalisasiNoWa)
    .pipe(
      z.string().regex(/^62[0-9]{8,13}$/, {
        error: "Nomor WhatsApp tidak valid, contoh 081234567890.",
      }),
    ),
  email,
  kataSandi: kataSandiBaru,
});

export const skemaLupaSandi = z.object({ email });

export const skemaAturSandi = z
  .object({
    kataSandi: kataSandiBaru,
    ulangiSandi: z.string(),
  })
  .refine((data) => data.kataSandi === data.ulangiSandi, {
    error: "Kata sandi tidak sama.",
    path: ["ulangiSandi"],
  });

export type KolomMasuk = keyof z.infer<typeof skemaMasuk>;
export type KolomDaftar = keyof z.input<typeof skemaDaftar>;
export type KolomLupaSandi = keyof z.infer<typeof skemaLupaSandi>;
export type KolomAturSandi = keyof z.infer<typeof skemaAturSandi>;

export type StatusForm<K extends string> = {
  pesan?: string;
  galat?: Partial<Record<K, string>>;
  // Nilai isian untuk diisi ulang setelah validasi gagal. Kata sandi tidak pernah dikembalikan.
  nilai?: Partial<Record<K, string>>;
  berhasil?: boolean;
};

export function galatPerKolom<K extends string>(galat: z.ZodError): Partial<Record<K, string>> {
  const hasil: Partial<Record<K, string>> = {};
  for (const isu of galat.issues) {
    const kolom = isu.path[0] as K | undefined;
    if (kolom && !hasil[kolom]) hasil[kolom] = isu.message;
  }
  return hasil;
}
