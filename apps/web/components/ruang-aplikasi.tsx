import type { ReactNode } from "react";
import { KepalaAplikasi } from "@/components/kepala-aplikasi";
import { NavigasiAplikasi } from "@/components/navigasi-aplikasi";

type Props = {
  peran: "umkm" | "toko";
  nama: string;
  penggunaId: string;
  jumlahBelumDibaca: number;
  // Jalur menu yang diberi titik merah (pengajuan/usulan menunggu tanggapan).
  titik?: string[];
  children: ReactNode;
};

// Saat dicetak (misalnya nota), navigasi dan kepala aplikasi disembunyikan.
// Pembungkus `contents` tidak membuat kotak sendiri, jadi tampilan layar dan posisi sticky
// kepala aplikasi tidak berubah.
export function RuangAplikasi({ peran, nama, penggunaId, jumlahBelumDibaca, titik, children }: Props) {
  return (
    <div className="min-h-dvh bg-krem print:bg-white">
      <div className="contents print:hidden">
        <NavigasiAplikasi peran={peran} titik={titik} />
      </div>

      <div className="min-w-0 pb-24 lg:ml-56 lg:pb-0 print:ml-0 print:pb-0">
        <div className="contents print:hidden">
          <KepalaAplikasi
            area={peran === "umkm" ? "UMKM" : "Toko"}
            nama={nama}
            penggunaId={penggunaId}
            jumlahBelumDibaca={jumlahBelumDibaca}
            hrefNotifikasi={`/${peran}/notifikasi`}
          />
        </div>

        {children}
      </div>
    </div>
  );
}
