import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { KepalaAplikasi } from "@/components/kepala-aplikasi";
import { BilahDemo } from "@/components/demo/bilah-demo";
import { wajibPeran } from "@/server/auth/sesi";
import { jumlahBelumDibaca } from "@/server/notifikasi/queries";
import { ambilProfilUmkm } from "@/server/profil/queries";

// Halaman aplikasi UMKM. Akun yang belum mengisi profil awal diarahkan ke onboarding.
export default async function LayoutAplikasiUmkm({ children }: { children: ReactNode }) {
  const pengguna = await wajibPeran("umkm");
  const profil = await ambilProfilUmkm(pengguna.id);
  if (!profil) redirect("/umkm/mulai");

  return (
    <div className="min-h-dvh bg-krem">
      <KepalaAplikasi
        area="UMKM"
        nama={profil.namaUsaha}
        penggunaId={pengguna.id}
        jumlahBelumDibaca={await jumlahBelumDibaca()}
        hrefNotifikasi="/umkm/notifikasi"
      />
      {pengguna.isDemo && <BilahDemo />}
      {children}
    </div>
  );
}
