import type { ReactNode } from "react";
import { KepalaAplikasi } from "@/components/kepala-aplikasi";
import { NavigasiAplikasi } from "@/components/navigasi-aplikasi";

type Props = {
  peran: "umkm" | "toko";
  nama: string;
  penggunaId: string;
  jumlahBelumDibaca: number;
  // Bilah mode demo, hanya diisi untuk akun demo.
  bilahDemo?: ReactNode;
  children: ReactNode;
};

export function RuangAplikasi({ peran, nama, penggunaId, jumlahBelumDibaca, bilahDemo, children }: Props) {
  return (
    <div className="min-h-dvh bg-krem">
      <NavigasiAplikasi peran={peran} />

      <div className="min-w-0 pb-24 lg:ml-56 lg:pb-0">
        <KepalaAplikasi
          area={peran === "umkm" ? "UMKM" : "Toko"}
          nama={nama}
          penggunaId={penggunaId}
          jumlahBelumDibaca={jumlahBelumDibaca}
          hrefNotifikasi={`/${peran}/notifikasi`}
        />
        {bilahDemo}

        {children}
      </div>
    </div>
  );
}
