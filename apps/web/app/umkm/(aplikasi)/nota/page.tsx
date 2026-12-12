import type { Metadata } from "next";
import Link from "next/link";
import { ChipFilterNota, DaftarNota } from "@/components/nota/daftar-nota";
import { kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { KeadaanKosong } from "@/components/ui/keadaan-kosong";
import { adalahFilterNota, daftarNota } from "@/server/nota/queries";

export const metadata: Metadata = { title: "Daftar nota · TitipJual" };

// Frame 08.
export default async function HalamanDaftarNota({
  searchParams,
}: {
  searchParams: Promise<{ status?: string | string[] }>;
}) {
  const { status } = await searchParams;
  const filter = adalahFilterNota(status) ? status : "semua";
  const { namaSaya, hariIni, adaNota, nota } = await daftarNota("umkm", filter);

  return (
    <main className="mx-auto grid max-w-5xl grid-cols-1 gap-4 px-4 pt-4 pb-6 lg:px-8 lg:pt-6 lg:pb-10">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[13px] font-bold text-aksen-tua">Setoran {namaSaya}</p>
          <h1 className="mt-0.5 text-2xl leading-8 font-bold tracking-[-0.3px]">Daftar nota</h1>
        </div>
        <Link href="/umkm/mitra" className={kelasTombol("garis")}>
          <Ikon nama="toko" ukuran={18} />
          Mitra saya
        </Link>
      </header>

      {!adaNota ? (
        <KeadaanKosong
          ikon="nota"
          judul="Belum ada nota"
          deskripsi="Nota muncul setelah kamu menghitung sisa di rak toko."
          aksi={
            <Link href="/umkm/titipan" className={kelasTombol("utama")}>
              <Ikon nama="paket" />
              Buka titipan
            </Link>
          }
        />
      ) : (
        <>
          <ChipFilterNota dasar="/umkm/nota" aktif={filter} peran="umkm" />
          {nota.length === 0 ? (
            <p className="rounded-2xl bg-white px-4 py-8 text-center text-sm text-redup shadow-halus">
              Tidak ada nota dengan status ini.
            </p>
          ) : (
            <DaftarNota nota={nota} hariIni={hariIni} dasar="/umkm/nota" peran="umkm" />
          )}
        </>
      )}
    </main>
  );
}
