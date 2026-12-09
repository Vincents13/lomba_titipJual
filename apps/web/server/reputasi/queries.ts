import "server-only";
import { buatKlienServer } from "@/server/supabase/server";
export async function reputasiRingkas(peran: "umkm" | "toko", ids: string[]) {
  const db = await buatKlienServer();
  if (!ids.length) return new Map<string, number | null>();
  const { data, error } = await db.rpc("reputasi_ringkas", { p_peran: peran, p_ids: ids });
  if (error) throw new Error("Reputasi gagal dimuat.");
  return new Map((data ?? []).map(r => [r.id, r.persen ?? null]));
}
export async function labelAktif() {
  const db = await buatKlienServer();
  const { data, error } = await db.rpc("label_aktif");
  if (error) throw new Error("Label gagal dimuat.");
  return new Map((data ?? []).map(r => [r.umkm_id, r]));
}
