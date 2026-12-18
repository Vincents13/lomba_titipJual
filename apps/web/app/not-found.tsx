import type { Metadata } from "next";
import Link from "next/link";
import { kelasTombol } from "@/components/ui/gaya";
import { KeadaanKosong } from "@/components/ui/keadaan-kosong";
import { Logo } from "@/components/ui/logo";

export const metadata: Metadata = { title: "Halaman tidak ditemukan · TitipJual" };

// Halaman 404 untuk alamat yang tidak ada atau data yang bukan milik pengguna.
export default function TidakDitemukan() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-lg content-center gap-6 px-4 py-10">
      <Link href="/" aria-label="TitipJual, ke halaman awal" className="justify-self-center"><Logo /></Link>
      <KeadaanKosong
        ikon="cari"
        judul="Halaman tidak ditemukan"
        deskripsi="Alamatnya mungkin salah ketik, atau datanya sudah dihapus atau bukan milik akunmu."
        aksi={<Link href="/" className={kelasTombol("utama", false, "px-5")}>Kembali ke halaman awal</Link>}
      />
    </main>
  );
}
