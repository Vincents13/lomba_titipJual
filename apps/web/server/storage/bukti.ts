import "server-only";
import type { buatKlienServer } from "@/server/supabase/server";
import { TIPE_KONTEN } from "./foto";

type KlienServer = Awaited<ReturnType<typeof buatKlienServer>>;

// Unggah bukti transfer ke bucket privat bukti-bayar atas nama pengguna yang masuk.
// Jalur "<nota_id>/<uuid>.<ekstensi>": kebijakan Storage hanya mengizinkan folder nota milik
// para pihak, dan tandai_sudah_bayar memeriksa awalan jalur yang sama. File tidak bisa diganti
// atau dihapus (tidak ada kebijakan update/delete), jadi upsert selalu false.
// Foto harus sudah lolos periksaFoto (jenis dari isi byte, maksimal 5 MB).
export async function unggahBukti(
  supabase: KlienServer,
  notaId: string,
  foto: { isi: Uint8Array; ekstensi: keyof typeof TIPE_KONTEN },
): Promise<string | null> {
  const jalur = `${notaId}/${crypto.randomUUID()}.${foto.ekstensi}`;
  const { error } = await supabase.storage.from("bukti-bayar").upload(jalur, foto.isi, {
    contentType: TIPE_KONTEN[foto.ekstensi],
    upsert: false,
  });
  return error ? null : jalur;
}
