import type { Metadata } from "next";
import { ChipFilterNota, DaftarNota } from "@/components/nota/daftar-nota";
import { KeadaanKosong } from "@/components/ui/keadaan-kosong";
import { rupiah } from "@/lib/format/angka";
import { adalahFilterNota, daftarNota } from "@/server/nota/queries";

export const metadata: Metadata = { title: "Setoran · TitipJual" };

// Frame 04, bagian daftar. Panel bayar menyusul di P6b.
export default async function HalamanSetoranToko({
  searchParams,
}: {
  searchParams: Promise<{ status?: string | string[] }>;
}) {
  const { status } = await searchParams;
  const filter = adalahFilterNota(status) ? status : "semua";
  const { hariIni, adaNota, belumLunas, nota } = await daftarNota("toko", filter);

  return (
    <main className="mx-auto grid max-w-5xl grid-cols-1 gap-4 px-4 pt-4 pb-6 lg:px-8 lg:pt-6 lg:pb-10">
      <header>
        <p className="text-[13px] font-bold text-aksen-tua">
          {belumLunas.jumlah} nota belum lunas · Total {rupiah(belumLunas.total)}
        </p>
        <h1 className="mt-0.5 text-2xl leading-8 font-bold tracking-[-0.3px]">Setoran</h1>
      </header>

      {!adaNota ? (
        <KeadaanKosong
          ikon="nota"
          judul="Belum ada nota"
          deskripsi="Nota muncul setelah UMKM menghitung sisa di rak kamu."
        />
      ) : (
        <>
          <ChipFilterNota dasar="/toko/setoran" aktif={filter} peran="toko" />
          {nota.length === 0 ? (
            <p className="rounded-2xl bg-white px-4 py-8 text-center text-sm text-redup shadow-halus">
              Tidak ada nota dengan status ini.
            </p>
          ) : (
            <DaftarNota nota={nota} hariIni={hariIni} dasar="/toko/nota" peran="toko" />
          )}
        </>
      )}
    </main>
  );
}
