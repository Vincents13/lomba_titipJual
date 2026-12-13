import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { berandaUntuk, adalahPeran, type Peran } from "@/lib/auth/peran";
import { buatKlienServer } from "@/server/supabase/server";

export type Pengguna = {
  id: string;
  nama: string;
  peran: Peran | null;
  isAdmin: boolean;
  isDemo: boolean;
};

// Pengguna yang sedang masuk beserta profilnya. Di-cache per permintaan agar layout
// dan halaman yang sama-sama memanggilnya hanya memicu satu kueri.
export const ambilPengguna = cache(async (): Promise<Pengguna | null> => {
  const supabase = await buatKlienServer();
  const { data, error } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (error || typeof id !== "string") return null;

  const { data: profil } = await supabase
    .from("profiles")
    .select("id, nama, peran, is_admin, is_demo")
    .eq("id", id)
    .maybeSingle();
  if (!profil) return null;

  return {
    id: profil.id,
    nama: profil.nama,
    peran: adalahPeran(profil.peran) ? profil.peran : null,
    isAdmin: profil.is_admin,
    isDemo: profil.is_demo,
  };
});

// Untuk halaman yang memerlukan login. Pengguna tanpa sesi diarahkan ke /masuk.
export async function wajibMasuk(lanjut?: string): Promise<Pengguna> {
  const pengguna = await ambilPengguna();
  if (!pengguna) {
    redirect(lanjut ? `/masuk?lanjut=${encodeURIComponent(lanjut)}` : "/masuk");
  }
  return pengguna;
}

// Untuk area /admin. Akun bukan admin diarahkan ke berandanya sendiri.
export async function wajibAdmin(): Promise<Pengguna> {
  const pengguna = await wajibMasuk("/admin");
  if (!pengguna.isAdmin) redirect(berandaUntuk(pengguna.peran));
  return pengguna;
}

// Untuk area /umkm dan /toko. Peran lain diarahkan ke berandanya sendiri.
export async function wajibPeran(peran: Peran): Promise<Pengguna & { peran: Peran }> {
  const pengguna = await wajibMasuk(`/${peran}`);
  if (pengguna.peran !== peran) redirect(berandaUntuk(pengguna.peran));
  return { ...pengguna, peran };
}
