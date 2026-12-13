import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { BilahDemo } from "@/components/demo/bilah-demo";
import { RuangAplikasi } from "@/components/ruang-aplikasi";
import { wajibPeran } from "@/server/auth/sesi";
import { jumlahBelumDibaca } from "@/server/notifikasi/queries";
import { ambilProfilToko } from "@/server/profil/queries";
import { kemitraanPerluTanggapan } from "@/server/kemitraan/tanggapan";

export default async function LayoutAplikasiToko({
  children,
}: {
  children: ReactNode;
}) {
  const pengguna = await wajibPeran("toko");
  const profil = await ambilProfilToko(pengguna.id);

  if (!profil) redirect("/toko/mulai");
  const perlu = await kemitraanPerluTanggapan(pengguna.id, "toko");

  return (
    <RuangAplikasi
      peran="toko"
      nama={profil.nama}
      penggunaId={pengguna.id}
      jumlahBelumDibaca={await jumlahBelumDibaca()}
      bilahDemo={pengguna.isDemo ? <BilahDemo /> : null}
      titik={perlu.length > 0 ? ["/toko", "/toko/pengajuan"] : []}
    >
      {children}
    </RuangAplikasi>
  );
}
