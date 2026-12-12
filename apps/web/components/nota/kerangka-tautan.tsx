import type { ReactNode } from "react";
import { KeadaanKosong } from "@/components/ui/keadaan-kosong";
import { Logo } from "@/components/ui/logo";

// Kerangka halaman tautan nota tanpa login (/n/[token] dan /n/[token]/klaim): satu kolom
// selebar 560px, juga di laptop, dengan aksen toko. Saat dicetak, latar putih penuh lebar dan
// logo besar diganti kop kecil (KopCetak) dari halaman nota.
export function KerangkaTautan({ children }: { children: ReactNode }) {
  return (
    <div data-peran="toko" className="min-h-dvh bg-krem print:bg-white">
      <main className="mx-auto grid w-full max-w-[560px] gap-4 px-4 pt-5 pb-10 print:max-w-none print:gap-3 print:p-0">
        <Logo className="print:hidden" />
        {children}
      </main>
    </div>
  );
}

// Semua penyebab tautan tidak berlaku ditampilkan sama.
export function TautanTidakBerlaku() {
  return (
    <KeadaanKosong
      ikon="nota"
      judul="Tautan tidak berlaku"
      deskripsi="Minta tautan baru ke UMKM yang mengirim nota ini."
    />
  );
}
