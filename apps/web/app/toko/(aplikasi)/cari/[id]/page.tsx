import type { Metadata } from "next";
import { Halaman } from "@/components/alur/bersama";
import { IsiDetailUmkm } from "@/components/katalog/detail-umkm";
import { wajibPeran } from "@/server/auth/sesi";

export const metadata: Metadata = { title: "Detail UMKM · TitipJual" };

// Profil UMKM dari menu Cari produk: tetap di dalam ruang kerja toko, dan tombol kembali membawa
// filter pencarian sebelumnya (?dari=...).
export default async function DetailUmkmToko({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lapor?: string; dari?: string; asal?: string }>;
}) {
  await wajibPeran("toko");
  const [{ id }, { lapor, dari, asal }] = await Promise.all([params, searchParams]);
  // Hanya parameter kueri yang dipakai ulang, dibangun ulang lewat URLSearchParams agar tidak bisa
  // dipakai untuk mengalihkan ke alamat lain.
  const kueri = new URLSearchParams(typeof dari === "string" ? dari.slice(0, 500) : "").toString();
  return (
    <IsiDetailUmkm id={id} lapor={lapor}
      kembali={asal === "beranda" ? { href: "/toko", label: "Beranda" } : { href: `/toko/cari${kueri ? `?${kueri}` : ""}`, label: "Cari produk" }}
      bungkus={(isi) => <Halaman>{isi}</Halaman>} />
  );
}
