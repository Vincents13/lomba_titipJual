import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { BilahDemo } from "@/components/demo/bilah-demo";
import { RuangAplikasi } from "@/components/ruang-aplikasi";
import { wajibPeran } from "@/server/auth/sesi";
import { jumlahBelumDibaca } from "@/server/notifikasi/queries";
import { ambilProfilUmkm } from "@/server/profil/queries";
import { ajakanMenungguUmkm } from "@/server/kemitraan/ajakan";
import { kemitraanPerluTanggapan } from "@/server/kemitraan/tanggapan";

export default async function LayoutAplikasiUmkm({
  children,
}: {
  children: ReactNode;
}) {
  const pengguna = await wajibPeran("umkm");
  const profil = await ambilProfilUmkm(pengguna.id);

  if (!profil) redirect("/umkm/mulai");
  const [perlu, ajakan] = await Promise.all([kemitraanPerluTanggapan(pengguna.id, "umkm"), ajakanMenungguUmkm(pengguna.id)]);

  return (
    <RuangAplikasi
      peran="umkm"
      nama={profil.namaUsaha}
      penggunaId={pengguna.id}
      jumlahBelumDibaca={await jumlahBelumDibaca()}
      bilahDemo={pengguna.isDemo ? <BilahDemo /> : null}
      titik={perlu.length + ajakan.length > 0 ? ["/umkm", "/umkm/kemitraan", "/umkm/akun"] : []}
    >
      {children}
    </RuangAplikasi>
  );
}
