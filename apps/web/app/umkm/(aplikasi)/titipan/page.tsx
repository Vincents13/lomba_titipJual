import type { Metadata } from "next";
import Link from "next/link";
import { KartuTitipan } from "@/components/titipan/kartu-titipan";
import { kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { KeadaanKosong } from "@/components/ui/keadaan-kosong";
import { Pesan } from "@/components/ui/pesan";
import { ambilTitipanUmkm } from "@/server/titipan/queries";

export const metadata: Metadata = { title: "Titipan · TitipJual" };

// Barang yang sedang ada di rak setiap toko langganan.
// HP: satu kolom. Laptop: kartu dalam dua kolom.
export default async function HalamanTitipan({
  searchParams,
}: {
  searchParams: Promise<{ tersimpan?: string | string[] }>;
}) {
  const [{ hariIni, toko }, { tersimpan }] = await Promise.all([ambilTitipanUmkm(), searchParams]);

  return (
    <main className="mx-auto grid max-w-5xl grid-cols-1 gap-4 px-4 pt-4 pb-6 lg:px-8 lg:pt-6 lg:pb-10">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl leading-8 font-bold tracking-[-0.3px]">Titipan</h1>
          <p className="mt-1 text-sm text-redup">Barang yang sedang ada di rak toko</p>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <Link href="/umkm/mitra" className={kelasTombol("garis")}>
            <Ikon nama="toko" ukuran={18} />
            Mitra saya
          </Link>
          {toko.length > 0 && (
            <Link href="/umkm/titipan/antar" className={kelasTombol("utama", false, "flex-1 sm:flex-none")}>
              <Ikon nama="plus" />
              Antar barang
            </Link>
          )}
        </div>
      </header>

      {tersimpan && <Pesan jenis="sukses">Surat titip tersimpan.</Pesan>}

      {toko.length === 0 ? (
        <KeadaanKosong
          ikon="toko"
          judul="Belum ada toko langganan"
          deskripsi="Cari toko lalu ajukan titip untuk mulai mengantar barang."
          aksi={
            <Link href="/umkm/cari" className={kelasTombol("utama")}>
              <Ikon nama="cari" />
              Cari toko
            </Link>
          }
        />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2 lg:gap-4">
          {toko.map((t) => (
            <KartuTitipan key={t.kemitraanId} toko={t} hariIni={hariIni} />
          ))}
        </div>
      )}
    </main>
  );
}
