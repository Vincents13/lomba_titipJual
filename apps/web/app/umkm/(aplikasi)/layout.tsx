import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { BilahDemo } from "@/components/demo/bilah-demo";
import { RuangAplikasi } from "@/components/ruang-aplikasi";
import { wajibPeran } from "@/server/auth/sesi";
import { jumlahBelumDibaca } from "@/server/notifikasi/queries";
import { ambilProfilUmkm } from "@/server/profil/queries";

export default async function LayoutAplikasiUmkm({
  children,
}: {
  children: ReactNode;
}) {
  const pengguna = await wajibPeran("umkm");
  const profil = await ambilProfilUmkm(pengguna.id);

  if (!profil) redirect("/umkm/mulai");

  return (
    <RuangAplikasi
      peran="umkm"
      nama={profil.namaUsaha}
      penggunaId={pengguna.id}
      jumlahBelumDibaca={await jumlahBelumDibaca()}
      bilahDemo={pengguna.isDemo ? <BilahDemo /> : null}
    >
      {children}
    </RuangAplikasi>
  );
}
