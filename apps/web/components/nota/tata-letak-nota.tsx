import type { ReactNode } from "react";
import { Kartu } from "@/components/ui/kartu";
import { BilahAksi } from "@/components/ui/kerangka";
import { TombolCetak } from "./tombol-cetak";

// Tata letak detail nota, dipakai UMKM dan toko.
// - HP: struk, panel aksi di BilahAksi (menempel di atas navigasi bawah selama struk dibaca),
//   lalu riwayat.
// - Laptop: struk di kiri; panel aksi dan riwayat di kanan, menempel di bawah kepala aplikasi.
// Panel aksi dirender di dua tempat; yang tidak tampil disembunyikan (display: none) sehingga
// tidak dibaca pembaca layar dan dialognya tidak pernah dibuka.
// `tambahan` (opsional, misalnya Bagikan tautan) dirender sekali di kolom kanan, di antara aksi
// dan riwayat: di HP kolom ini bertumpuk setelah BilahAksi, jadi urutannya struk, aksi,
// tambahan, riwayat.
// Tombol Cetak / simpan PDF: di HP tepat di bawah struk, di laptop di kolom kanan di bawah aksi.
// Saat dicetak (varian print:) hanya struk dan riwayat yang tampil, dalam satu kolom.
export function TataLetakNota({
  struk,
  aksi,
  riwayat,
  tambahan,
}: {
  struk: ReactNode;
  aksi: ReactNode;
  riwayat: ReactNode;
  tambahan?: ReactNode;
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-5 lg:items-start lg:gap-6 print:block">
      <div className="grid gap-4 lg:col-span-3">
        {struk}
        <div className="lg:hidden print:hidden">
          <TombolCetak />
        </div>
      </div>

      <div className="sticky bottom-[calc(3.75rem+max(0.25rem,env(safe-area-inset-bottom)))] z-20 -mx-4 lg:hidden print:hidden">
        <BilahAksi>{aksi}</BilahAksi>
      </div>

      <div className="grid gap-4 lg:sticky lg:top-24 lg:col-span-2 print:static print:mt-4">
        <Kartu className="hidden lg:grid lg:p-5 print:hidden">{aksi}</Kartu>
        <div className="hidden lg:block print:hidden">
          <TombolCetak />
        </div>
        {tambahan && <div className="contents print:hidden">{tambahan}</div>}
        {riwayat}
      </div>
    </div>
  );
}
