import "server-only";
import type { buatKlienServer } from "@/server/supabase/server";

type KlienServer = Awaited<ReturnType<typeof buatKlienServer>>;

// Unggah foto produk dan foto toko ke Supabase Storage atas nama pengguna yang masuk.
// Kebijakan Storage hanya mengizinkan folder "<id pengguna>/..." (migrasi storage).

// "ktp" adalah bucket privat untuk verifikasi akun (dihapus setelah admin memutuskan).
export type BucketFoto = "produk" | "toko" | "ktp";

const UKURAN_MAKS = 5 * 1024 * 1024;

// Jenis file ditentukan dari isi byte awal, bukan dari nama atau tipe kiriman browser,
// supaya file HTML/SVG yang diganti namanya menjadi .jpg tetap ditolak.
function jenisDariIsi(awal: Uint8Array): "jpg" | "png" | "webp" | null {
  if (awal[0] === 0xff && awal[1] === 0xd8 && awal[2] === 0xff) return "jpg";
  if (awal[0] === 0x89 && awal[1] === 0x50 && awal[2] === 0x4e && awal[3] === 0x47) return "png";
  const teks = String.fromCharCode(...awal.slice(0, 4)) + String.fromCharCode(...awal.slice(8, 12));
  if (teks === "RIFFWEBP") return "webp";
  return null;
}

export const TIPE_KONTEN = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;

export type HasilPeriksaFoto =
  | { status: "kosong" }
  | { status: "galat"; galat: string }
  | { status: "ok"; isi: Uint8Array; ekstensi: "jpg" | "png" | "webp" };

// Foto bersifat opsional: kolom kosong menghasilkan status "kosong".
export async function periksaFoto(nilai: FormDataEntryValue | null): Promise<HasilPeriksaFoto> {
  if (!(nilai instanceof File) || nilai.size === 0) return { status: "kosong" };
  if (nilai.size > UKURAN_MAKS) return { status: "galat", galat: "Ukuran foto maksimal 5 MB." };

  const isi = new Uint8Array(await nilai.arrayBuffer());
  const ekstensi = jenisDariIsi(isi.subarray(0, 12));
  if (!ekstensi) {
    return { status: "galat", galat: "Format foto harus JPG, PNG, atau WEBP." };
  }
  return { status: "ok", isi, ekstensi };
}

export async function unggahFoto(
  supabase: KlienServer,
  bucket: BucketFoto,
  penggunaId: string,
  foto: { isi: Uint8Array; ekstensi: "jpg" | "png" | "webp" },
): Promise<string | null> {
  const jalur = `${penggunaId}/${crypto.randomUUID()}.${foto.ekstensi}`;
  const { error } = await supabase.storage.from(bucket).upload(jalur, foto.isi, {
    contentType: TIPE_KONTEN[foto.ekstensi],
    cacheControl: "31536000",
    upsert: false,
  });
  return error ? null : jalur;
}

export async function hapusFoto(supabase: KlienServer, bucket: BucketFoto, jalur: string) {
  await supabase.storage.from(bucket).remove([jalur]);
}
