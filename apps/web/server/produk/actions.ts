"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { galatPerKolom, type StatusForm } from "@/lib/auth/skema";
import { skemaProduk, type KolomProduk } from "@/lib/profil/skema";
import { wajibPeran } from "@/server/auth/sesi";
import { buatKlienServer } from "@/server/supabase/server";
import { periksaFoto, unggahFoto, hapusFoto } from "@/server/storage/foto";

export async function simpanProduk(id: string | null, _status: StatusForm<KolomProduk>, form: FormData): Promise<StatusForm<KolomProduk>> {
  const pengguna = await wajibPeran("umkm");
  const kolom = ["nama", "kategori", "hargaJual", "hargaSetor", "modal", "masaSimpan", "noPirt", "halal"] as const;
  const nilai: Partial<Record<KolomProduk, string>> = {};
  for (const k of kolom) nilai[k] = String(form.get(k) ?? "");
  const d = skemaProduk.safeParse({ ...nilai, kategori: nilai.kategori || undefined,
    modal: nilai.modal || undefined, noPirt: nilai.noPirt || undefined, halal: nilai.halal || undefined });
  const foto = await periksaFoto(form.get("foto"));
  if (!d.success || foto.status === "galat") {
    const galat = d.success ? {} : galatPerKolom<KolomProduk>(d.error);
    if (foto.status === "galat") galat.foto = foto.galat;
    return { galat, nilai };
  }
  const supabase = await buatKlienServer();
  if (id) {
    const { data, error } = await supabase.from("produk").select("id").eq("id", id).eq("umkm_id", pengguna.id).maybeSingle();
    if (error || !data) return { pesan: "Produk tidak ditemukan atau bukan milikmu.", nilai };
  }
  const jalur = foto.status === "ok" ? await unggahFoto(supabase, "produk", pengguna.id, foto) : null;
  if (foto.status === "ok" && !jalur) return { galat: { foto: "Foto gagal diunggah." }, nilai };
  const p = { p_nama: d.data.nama, p_kategori: d.data.kategori,
    p_harga_jual: d.data.hargaJual, p_harga_setor_standar: d.data.hargaSetor,
    p_masa_simpan_hari: d.data.masaSimpan, p_modal: d.data.modal,
    p_no_pirt: d.data.noPirt, p_sertifikat_halal: d.data.halal, p_foto_path: jalur ?? undefined };
  const { error } = id ? await supabase.rpc("ubah_produk", { ...p, p_id: id }) : await supabase.rpc("buat_produk", p);
  if (error) {
    if (jalur) await hapusFoto(supabase, "produk", jalur);
    return { pesan: "Produk gagal disimpan. Periksa isian dan coba lagi.", nilai };
  }
  // Foto lama tidak dihapus otomatis agar tautan lama tidak rusak.
  revalidatePath("/umkm/akun");
  revalidatePath("/umkm/akun/produk");
  redirect("/umkm/akun/produk");
}
