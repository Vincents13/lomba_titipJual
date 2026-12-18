"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { wajibMasuk } from "@/server/auth/sesi";
import { buatKlienServer } from "@/server/supabase/server";
import { denganAsal } from "@/lib/navigasi/asal";

function jalurNotifikasi(peran: string | null) {
  return peran === "toko" ? "/toko/notifikasi" : "/umkm/notifikasi";
}

// Tautan notifikasi ditulis database dan selalu jalur internal; tetap diperiksa agar
// redirect tidak pernah keluar dari aplikasi.
// Lonceng ada di layout bersama /umkm atau /toko. Layout bersama tidak dirender ulang saat
// redirect, jadi angkanya harus disegarkan eksplisit.
function segarkanLonceng(peran: string | null) {
  revalidatePath(peran === "toko" ? "/toko" : "/umkm", "layout");
}

function tautanAman(tautan: string | null): string | null {
  return tautan && tautan.startsWith("/") && !tautan.startsWith("//") ? tautan : null;
}

// Tandai satu notifikasi dibaca lalu buka halamannya.
export async function bukaNotifikasi(formData: FormData): Promise<void> {
  const pengguna = await wajibMasuk();
  const id = Number(formData.get("id"));
  if (!Number.isSafeInteger(id) || id <= 0) redirect(jalurNotifikasi(pengguna.peran));

  const supabase = await buatKlienServer();
  const { data } = await supabase.from("notifikasi").select("tautan, dibaca_pada").eq("id", id).maybeSingle();
  if (data && data.dibaca_pada === null) {
    await supabase.from("notifikasi").update({ dibaca_pada: new Date().toISOString() }).eq("id", id);
    segarkanLonceng(pengguna.peran);
  }
  const tujuan = tautanAman(data?.tautan ?? null);
  // dari=notifikasi: tautan "← kembali" di halaman tujuan mengarah lagi ke daftar notifikasi.
  redirect(tujuan ? (tujuan.includes("dari=") ? tujuan : denganAsal(tujuan, "notifikasi")) : jalurNotifikasi(pengguna.peran));
}

export async function tandaiSemuaDibaca(): Promise<void> {
  const pengguna = await wajibMasuk();
  const supabase = await buatKlienServer();
  await supabase.from("notifikasi").update({ dibaca_pada: new Date().toISOString() }).is("dibaca_pada", null);
  segarkanLonceng(pengguna.peran);
  redirect(jalurNotifikasi(pengguna.peran));
}
