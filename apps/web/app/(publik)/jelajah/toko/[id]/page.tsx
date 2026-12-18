import { KerangkaPublik } from "@/components/alur/jelajah";
import { IsiDetailToko } from "@/components/katalog/detail-toko";
import { ambilPengguna } from "@/server/auth/sesi";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Detail toko · TitipJual" };

// Detail toko di katalog publik. UMKM yang datang dari Cari toko memakai /umkm/cari/[id].
export default async function DetailToko({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ lapor?: string }> }) {
  const [{ id }, { lapor }, pengguna] = await Promise.all([params, searchParams, ambilPengguna()]);
  return (
    <IsiDetailToko id={id} lapor={lapor} kembali={{ href: "/jelajah", label: "Jelajah" }}
      bungkus={(isi) => <KerangkaPublik pengguna={pengguna}>{isi}</KerangkaPublik>} />
  );
}
