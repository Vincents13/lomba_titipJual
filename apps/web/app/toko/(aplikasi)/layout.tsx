import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { KepalaAplikasi } from "@/components/kepala-aplikasi";
import { BilahDemo } from "@/components/demo/bilah-demo";
import { RuangAplikasi } from "@/components/ruang-aplikasi";
import { wajibPeran } from "@/server/auth/sesi";
import { jumlahBelumDibaca } from "@/server/notifikasi/queries";
import { ambilProfilToko } from "@/server/profil/queries";

export default async function LayoutAplikasiToko({
  children,
}: {
  children: ReactNode;
}) {
  const pengguna = await wajibPeran("toko");
  const profil = await ambilProfilToko(pengguna.id);

  if (!profil) redirect("/toko/mulai");

  return (
    <div className="min-h-dvh bg-krem">
      <KepalaAplikasi
        area="Toko"
        nama={profil.nama}
        penggunaId={pengguna.id}
        jumlahBelumDibaca={await jumlahBelumDibaca()}
        hrefNotifikasi="/toko/notifikasi"
      />
      {pengguna.isDemo && <BilahDemo />}
    <RuangAplikasi peran="toko" nama={profil.nama}>
      {children}
    </RuangAplikasi>
  );
}
