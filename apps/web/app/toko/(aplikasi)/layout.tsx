import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { KepalaAplikasi } from "@/components/kepala-aplikasi";
import { wajibPeran } from "@/server/auth/sesi";
import { ambilProfilToko } from "@/server/profil/queries";

// Halaman aplikasi toko. Akun yang belum mengisi profil awal diarahkan ke onboarding.
export default async function LayoutAplikasiToko({ children }: { children: ReactNode }) {
  const pengguna = await wajibPeran("toko");
  const profil = await ambilProfilToko(pengguna.id);
  if (!profil) redirect("/toko/mulai");

  return (
    <div className="min-h-dvh bg-krem">
      <KepalaAplikasi area="Toko" nama={profil.nama} />
      {children}
    </div>
  );
}
