import { FormPengaturan } from "@/components/admin/form-admin";
import { Kartu } from "@/components/ui/kartu";
import { KELOMPOK_PENGATURAN, ringkasNilai } from "@/lib/admin/pengaturan";
import { tanggalJam } from "@/lib/format/tanggal";
import { daftarPengaturan } from "@/server/admin/queries";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Pengaturan · Panel admin · TitipJual" };

export default async function PengaturanAdmin() {
  const tersimpan = await daftarPengaturan();

  return (
    <>
      <header className="grid gap-1">
        <h1 className="text-2xl font-bold">Pengaturan</h1>
        <p className="text-sm text-redup">
          Berlaku untuk semua pengguna mulai job harian berikutnya (07.00 WIB) atau saat data dibuka lagi. Setiap
          perubahan tercatat di Ringkasan.
        </p>
      </header>

      {KELOMPOK_PENGATURAN.map((kelompok) => (
        <Kartu key={kelompok.judul} className="grid gap-4">
          <h2 className="font-bold">{kelompok.judul}</h2>
          {kelompok.isi.map((def) => {
            const baris = tersimpan.get(def.kunci);
            if (!baris) return null;
            return (
              <div key={def.kunci} className="grid gap-1 border-t border-garis pt-4 first-of-type:border-0 first-of-type:pt-0">
                <FormPengaturan def={def} nilai={baris.nilai} />
                <p className="text-[13px] text-redup">
                  {baris.keterangan} Sekarang: <b>{ringkasNilai(def, baris.nilai)}</b> · diubah {tanggalJam(baris.diubah_pada)}
                </p>
              </div>
            );
          })}
        </Kartu>
      ))}
    </>
  );
}
