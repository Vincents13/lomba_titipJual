import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { KepalaAplikasi } from "@/components/kepala-aplikasi";
import { wajibPeran } from "@/server/auth/sesi";
import { ambilProfilUmkm } from "@/server/profil/queries";

// Halaman aplikasi UMKM. Akun yang belum mengisi profil awal diarahkan ke onboarding.
export default async function LayoutAplikasiUmkm({ children }: { children: ReactNode }) {
  const pengguna = await wajibPeran("umkm");
  const profil = await ambilProfilUmkm(pengguna.id);
  if (!profil) redirect("/umkm/mulai");

  return (
    <div className="min-h-dvh bg-krem">
      <KepalaAplikasi area="UMKM" nama={profil.namaUsaha} />
      {children}
    </div>
  );
}
