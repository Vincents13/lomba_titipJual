import type { Metadata } from "next";
import Link from "next/link";
import { KartuRakToko } from "@/components/titipan/kartu-rak-toko";
import { kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { KeadaanKosong } from "@/components/ui/keadaan-kosong";
import { ambilTitipanToko } from "@/server/titipan/queries";

export const metadata: Metadata = { title: "Titipan di rak · TitipJual" };

// Frame 05. HP: satu kolom. Laptop: dua kolom.
export default async function HalamanTitipanToko() {
  const { hariIni, titipan, jumlahMitra } = await ambilTitipanToko();

  return (
    <main className="mx-auto grid max-w-5xl grid-cols-1 gap-4 px-4 pt-4 pb-6 lg:px-8 lg:pt-6 lg:pb-10">
      <header>
        <p className="text-[13px] font-bold text-aksen-tua">
          {titipan.length} produk · {jumlahMitra} mitra
        </p>
        <h1 className="mt-0.5 text-2xl leading-8 font-bold tracking-[-0.3px]">Titipan di rak</h1>
        <p className="mt-1 text-[13px] text-redup">
          Angka di rak: sisa dari hitungan terakhir yang dikonfirmasi, ditambah antaran sesudahnya.
        </p>
      </header>

      {titipan.length === 0 ? (
        <KeadaanKosong
          ikon="paket"
          judul="Rak masih kosong"
          deskripsi="Titipan muncul setelah UMKM mengantar barang ke toko kamu."
          aksi={
            <Link href="/toko/cari" className={kelasTombol("utama")}>
              <Ikon nama="cari" />
              Cari produk UMKM
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
          {titipan.map((t) => (
            <KartuRakToko key={`${t.kemitraanId}:${t.produkId}`} titipan={t} hariIni={hariIni} />
          ))}
        </div>
      )}
    </main>
  );
}
