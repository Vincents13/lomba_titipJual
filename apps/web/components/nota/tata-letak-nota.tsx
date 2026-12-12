import type { ReactNode } from "react";
import { Kartu } from "@/components/ui/kartu";
import { BilahAksi } from "@/components/ui/kerangka";

// Tata letak detail nota, dipakai UMKM dan toko.
// - HP: struk, panel aksi di BilahAksi (menempel di atas navigasi bawah selama struk dibaca),
//   lalu riwayat.
// - Laptop: struk di kiri; panel aksi dan riwayat di kanan, menempel di bawah kepala aplikasi.
// Panel aksi dirender di dua tempat; yang tidak tampil disembunyikan (display: none) sehingga
// tidak dibaca pembaca layar dan dialognya tidak pernah dibuka.
// `tambahan` (opsional, misalnya Bagikan tautan) dirender sekali di kolom kanan, di antara aksi
// dan riwayat: di HP kolom ini bertumpuk setelah BilahAksi, jadi urutannya struk, aksi,
// tambahan, riwayat.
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
    <div className="grid gap-4 lg:grid-cols-5 lg:items-start lg:gap-6">
      <div className="lg:col-span-3">{struk}</div>

      <div className="sticky bottom-[calc(3.75rem+max(0.25rem,env(safe-area-inset-bottom)))] z-20 -mx-4 lg:hidden">
        <BilahAksi>{aksi}</BilahAksi>
      </div>

      <div className="grid gap-4 lg:sticky lg:top-24 lg:col-span-2">
        <Kartu className="hidden lg:grid lg:p-5">{aksi}</Kartu>
        {tambahan}
        {riwayat}
      </div>
    </div>
  );
}
