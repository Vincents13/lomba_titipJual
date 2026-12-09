import "server-only";
import { wajibPeran } from "@/server/auth/sesi";
import { buatKlienServer } from "@/server/supabase/server";

export async function daftarProdukSaya() {
  const pengguna = await wajibPeran("umkm");
  const supabase = await buatKlienServer();
  const { data, error } = await supabase.from("produk").select("*")
    .eq("umkm_id", pengguna.id).order("dibuat_pada", { ascending: false });
  if (error) throw new Error("Produk gagal dimuat.");
  const { data: biaya, error: galatBiaya } = await supabase.from("produk_biaya").select("produk_id, modal");
  if (galatBiaya) throw new Error("Modal gagal dimuat.");
  const modal = new Map(biaya.map(b => [b.produk_id, b.modal]));
  return data.map(p => ({ ...p, modal: modal.get(p.id) ?? null,
    fotoUrl: p.foto_path ? supabase.storage.from("produk").getPublicUrl(p.foto_path).data.publicUrl : null }));
}
export type ProdukSaya = Awaited<ReturnType<typeof daftarProdukSaya>>[number];
