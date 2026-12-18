import { KerangkaPublik } from "@/components/alur/jelajah";
import { IsiDetailUmkm } from "@/components/katalog/detail-umkm";
import { ambilPengguna } from "@/server/auth/sesi";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Detail UMKM · TitipJual" };

// Profil UMKM di katalog publik. Toko yang datang dari Cari produk memakai /toko/cari/[id].
export default async function ProfilUmkm({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ lapor?: string }> }) {
  const [{ id }, { lapor }, pengguna] = await Promise.all([params, searchParams, ambilPengguna()]);
  return (
    <IsiDetailUmkm id={id} lapor={lapor} kembali={{ href: "/jelajah", label: "Jelajah" }}
      bungkus={(isi) => <KerangkaPublik pengguna={pengguna}>{isi}</KerangkaPublik>} />
  );
}
