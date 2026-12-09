import type { ReactNode } from "react";
import { redirect } from "next/navigation";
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
    <RuangAplikasi
      peran="toko"
      nama={profil.nama}
      penggunaId={pengguna.id}
      jumlahBelumDibaca={await jumlahBelumDibaca()}
      bilahDemo={pengguna.isDemo ? <BilahDemo /> : null}
    >
      {children}
    </RuangAplikasi>
  );
}
