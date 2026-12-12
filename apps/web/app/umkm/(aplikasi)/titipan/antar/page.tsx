import type { Metadata } from "next";
import Link from "next/link";
import { TautanKembali } from "@/components/kemitraan/rincian-kontrak";
import { FormAntar } from "@/components/titipan/form-antar";
import { kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { KeadaanKosong } from "@/components/ui/keadaan-kosong";
import { buatSuratTitip } from "@/server/titipan/actions";
import { ambilFormAntar } from "@/server/titipan/queries";

export const metadata: Metadata = { title: "Buat surat titip · TitipJual" };

// Frame Figma 05. HP: satu kolom, ringkasan dan tombol menempel di bawah.
// Laptop: form di kiri, kartu ringkasan menempel di kanan.
export default async function HalamanAntarBarang({
  searchParams,
}: {
  searchParams: Promise<{ mitra?: string | string[] }>;
}) {
  const [{ hariIni, mitra }, { mitra: mitraParam }] = await Promise.all([ambilFormAntar(), searchParams]);
  const mitraAwal = mitra.find((m) => m.id === mitraParam)?.id ?? (mitra.length === 1 ? mitra[0].id : "");

  return (
    <main className="mx-auto grid max-w-5xl grid-cols-1 gap-4 px-4 pt-3 lg:px-8 lg:pt-6 lg:pb-10">
      <TautanKembali href="/umkm/titipan">Titipan</TautanKembali>
      <header>
        <p className="text-[13px] font-bold text-aksen-tua">Pengantaran baru</p>
        <h1 className="mt-0.5 text-2xl leading-8 font-bold tracking-[-0.3px]">Buat surat titip</h1>
      </header>

      {mitra.length === 0 ? (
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
        <FormAntar
          aksi={buatSuratTitip}
          mitra={mitra}
          mitraAwal={mitraAwal}
          hariIni={hariIni}
        />
      )}
    </main>
  );
}
