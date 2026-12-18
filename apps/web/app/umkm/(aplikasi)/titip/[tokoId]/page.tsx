import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { FormTitip } from "@/components/alur/form-titip";
import { Halaman, JudulHalaman } from "@/components/alur/bersama";
import { KeadaanKosong } from "@/components/ui/keadaan-kosong";
import { kelasTombol } from "@/components/ui/gaya";
import { adalahUuid } from "@/lib/kemitraan/skema";
import { bacaAsal, tautanAsal } from "@/lib/navigasi/asal";
import { ambilFormTitip } from "@/server/alur/titip";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Titip ke toko · TitipJual" };

// Form titip ke toko terdaftar (SERAH-TERIMA alur C). Titipan pertama menunggu Terima/Tolak toko;
// setelah diterima, pengantaran berikutnya lewat Kunjungan.
export default async function HalamanTitip({
  params, searchParams,
}: {
  params: Promise<{ tokoId: string }>;
  searchParams: Promise<{ dari?: string }>;
}) {
  const [{ tokoId }, { dari }] = await Promise.all([params, searchParams]);
  const asal = bacaAsal(dari);
  if (!adalahUuid(tokoId)) notFound();
  const data = await ambilFormTitip(tokoId);
  // Masih ada barang di rak: hitung dulu lewat Kunjungan (yang juga bisa isi ulang).
  // Rak kosong: pengantaran baru lewat form ini dan langsung tercatat. Halaman Kunjungan
  // mengarahkan ke sini saat rak kosong, jadi syarat ini mencegah pengalihan bolak-balik.
  if (data.hubungan?.status === "aktif" && data.hubungan.adaDiRak) redirect(`/umkm/kunjungan/${data.hubungan.id}${asal ? `?dari=${asal}` : ""}`);
  const aktif = data.hubungan?.status === "aktif";

  return (
    <Halaman sempit>
      <JudulHalaman
        judul={`Titip ke ${data.toko.nama}`}
        sub={aktif ? "Rak kosong. Pengantaran ini langsung tercatat tanpa menunggu toko." : data.toko.wilayah}
        kembali={asal ? tautanAsal("umkm", asal, "beranda") : { href: `/umkm/cari/${tokoId}`, label: "Profil toko" }}
      />
      {data.hubungan?.status === "diajukan" ? (
        <KeadaanKosong
          ikon="jam"
          judul="Menunggu jawaban toko"
          deskripsi="Titipan pertamamu sudah dikirim. Kamu akan diberi tahu saat toko menerima atau menolaknya."
          aksi={<Link href="/umkm" className={kelasTombol("garis")}>Kembali ke beranda</Link>}
        />
      ) : !aktif && !data.toko.menerima ? (
        <KeadaanKosong
          ikon="toko"
          judul="Toko sedang tidak menerima titipan"
          deskripsi="Coba toko lain di sekitarmu."
          aksi={<Link href="/umkm/cari" className={kelasTombol("utama")}>Cari toko lain</Link>}
        />
      ) : data.produk.length === 0 ? (
        <KeadaanKosong
          ikon="paket"
          judul="Belum ada produk"
          deskripsi="Tambahkan produk dulu, lalu kembali ke sini untuk menitipkannya."
          aksi={<Link href="/umkm/akun/produk/tambah" className={kelasTombol("utama")}>Tambah produk</Link>}
        />
      ) : (
        <FormTitip mode="toko" tujuanId={tokoId} namaToko={data.toko.nama} syarat={data.syarat} produk={data.produk} hariIni={data.hariIni} titipPertama={!data.hubungan} />
      )}
    </Halaman>
  );
}
