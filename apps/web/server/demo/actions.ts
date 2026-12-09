"use server";

import { redirect } from "next/navigation";
import { adalahPeran, berandaUntuk } from "@/lib/auth/peran";
import { wajibMasuk } from "@/server/auth/sesi";
import { buatKlienAdmin } from "@/server/supabase/admin";
import { buatKlienServer } from "@/server/supabase/server";

// Pindah dari akun demo ke akun pasangannya (UMKM <-> toko) tanpa kata sandi.
// Pasangan dibaca lewat RPC yang hanya mengembalikan data bila kedua akun bertanda demo,
// lalu server membuat tautan masuk sekali pakai untuk akun itu dan langsung memakainya.
export async function gantiPeranDemo(): Promise<void> {
  const pengguna = await wajibMasuk();
  if (!pengguna.isDemo) redirect(berandaUntuk(pengguna.peran));

  const supabase = await buatKlienServer();
  const { data: pasangan } = await supabase.rpc("akun_pasangan_demo").maybeSingle();
  if (!pasangan || !adalahPeran(pasangan.peran)) redirect(berandaUntuk(pengguna.peran));

  const { data: tautan, error } = await buatKlienAdmin().auth.admin.generateLink({
    type: "magiclink",
    email: pasangan.email,
  });
  const tokenHash = tautan?.properties?.hashed_token;
  if (error || !tokenHash) {
    // Penyebab tersering: SUPABASE_SECRET_KEY bukan kunci "Secret" (sb_secret_...) proyek ini.
    console.error("[demo] gagal membuat tautan masuk akun pasangan:", error?.message ?? "token kosong");
    redirect(berandaUntuk(pengguna.peran));
  }

  // Tutup sesi akun saat ini di perangkat ini, lalu buka sesi akun pasangan.
  await supabase.auth.signOut({ scope: "local" });
  const { error: galatMasuk } = await supabase.auth.verifyOtp({ type: "email", token_hash: tokenHash });
  if (galatMasuk) {
    console.error("[demo] gagal membuka sesi akun pasangan:", galatMasuk.message);
    redirect("/masuk");
  }

  redirect(berandaUntuk(pasangan.peran));
}
