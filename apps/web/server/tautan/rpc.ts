import "server-only";
import type { Enums } from "@/lib/supabase/database.types";
import { buatKlienAdmin } from "@/server/supabase/admin";

// Aksi tanpa login lewat tautan nota (hanya service_role). Fungsi database mengembalikan
// {ok, pesan} untuk galat aturan nota, atau raise P0001 bila tautan tidak berlaku atau nota
// milik toko terdaftar. Keduanya diseragamkan menjadi { ok, pesan }.

export type HasilTautan = { ok: true } | { ok: false; pesan: string };

const PESAN_GAGAL = "Gagal menyimpan. Periksa koneksi internet, lalu coba lagi.";

function hasilDari(data: unknown, error: { code?: string; message: string } | null): HasilTautan {
  if (error) {
    // Pesan P0001/22023 sudah ditulis untuk pengguna; selain itu pesan umum.
    return { ok: false, pesan: error.code === "P0001" || error.code === "22023" ? error.message : PESAN_GAGAL };
  }
  const d = typeof data === "object" && data !== null ? (data as Record<string, unknown>) : null;
  if (d?.ok === true) return { ok: true };
  return { ok: false, pesan: typeof d?.pesan === "string" ? d.pesan : PESAN_GAGAL };
}

export async function konfirmasiLewatTautanRpc(token: string, versi: number): Promise<HasilTautan> {
  const { data, error } = await buatKlienAdmin().rpc("konfirmasi_lewat_tautan", { p_token: token, p_versi: versi });
  return hasilDari(data, error);
}

export async function sanggahLewatTautanRpc(token: string, versi: number, alasan: string): Promise<HasilTautan> {
  const { data, error } = await buatKlienAdmin().rpc("sanggah_lewat_tautan", {
    p_token: token,
    p_versi: versi,
    p_alasan: alasan,
  });
  return hasilDari(data, error);
}

export async function tandaiBayarLewatTautanRpc(
  token: string,
  metode: Enums<"metode_bayar">,
  catatan: string | undefined,
): Promise<HasilTautan> {
  const { data, error } = await buatKlienAdmin().rpc("tandai_bayar_lewat_tautan", {
    p_token: token,
    p_metode: metode,
    p_catatan: catatan,
  });
  return hasilDari(data, error);
}
