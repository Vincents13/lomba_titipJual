import type { Metadata } from "next";
import { Halaman } from "@/components/alur/bersama";
import { IsiDetailToko } from "@/components/katalog/detail-toko";
import { wajibPeran } from "@/server/auth/sesi";

export const metadata: Metadata = { title: "Detail toko · TitipJual" };

// Detail toko dari menu Cari toko: tetap di dalam ruang kerja UMKM (sidebar dan kepala aplikasi),
// dan tombol kembali membawa filter pencarian sebelumnya (?dari=...).
export default async function DetailTokoUmkm({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lapor?: string; dari?: string }>;
}) {
  await wajibPeran("umkm");
  const [{ id }, { lapor, dari }] = await Promise.all([params, searchParams]);
  // Hanya parameter kueri yang dipakai ulang, dibangun ulang lewat URLSearchParams agar tidak bisa
  // dipakai untuk mengalihkan ke alamat lain.
  const kueri = new URLSearchParams(typeof dari === "string" ? dari.slice(0, 500) : "").toString();
  return (
    <IsiDetailToko id={id} lapor={lapor} kembali={{ href: `/umkm/cari${kueri ? `?${kueri}` : ""}`, label: "Cari toko" }}
      bungkus={(isi) => <Halaman>{isi}</Halaman>} />
  );
}
