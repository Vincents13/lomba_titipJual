import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TautanKembali } from "@/components/kemitraan/rincian-kontrak";
import { FormHitung } from "@/components/titipan/form-hitung";
import { kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { KeadaanKosong } from "@/components/ui/keadaan-kosong";
import { Pesan } from "@/components/ui/pesan";
import { adalahUuid } from "@/lib/kemitraan/skema";
import { kirimHitungSisa } from "@/server/titipan/actions";
import { ambilFormHitung } from "@/server/titipan/queries";

export const metadata: Metadata = { title: "Hitung sisa · TitipJual" };

// Frame 06. HP: satu kolom, ringkasan dan tombol menempel di bawah.
// Laptop: isian di kiri, rak dan ringkasan di kanan.
export default async function HalamanHitungSisa({ params }: { params: Promise<{ kemitraanId: string }> }) {
  const { kemitraanId } = await params;
  if (!adalahUuid(kemitraanId)) notFound();
  const data = await ambilFormHitung(kemitraanId);
  if (!data) notFound();

  const kepala = (
    <header>
      <p className="text-[13px] font-bold text-aksen-tua">{data.namaToko}</p>
      <h1 className="mt-0.5 text-2xl leading-8 font-bold tracking-[-0.3px]">Hitung sisa</h1>
    </header>
  );

  return (
    <main className="mx-auto grid max-w-5xl grid-cols-1 gap-4 px-4 pt-3 lg:px-8 lg:pt-6 lg:pb-10">
      <TautanKembali href="/umkm/titipan">Titipan</TautanKembali>

      {data.notaTerbuka ? (
        <>
          {kepala}
          <Pesan jenis="info">
            Nota{" "}
            <Link href={`/umkm/nota/${data.notaTerbuka.id}`} className="font-bold underline">
              {data.notaTerbuka.nomor}
            </Link>{" "}
            {data.notaTerbuka.status === "disanggah"
              ? "disanggah toko. Revisi nota itu dulu sebelum menghitung lagi."
              : "masih menunggu konfirmasi toko. Hitung sisa berikutnya bisa dilakukan setelah nota itu dikonfirmasi."}
          </Pesan>
        </>
      ) : data.produk.length === 0 ? (
        <>
          {kepala}
          <KeadaanKosong
            ikon="paket"
            judul="Rak kosong"
            deskripsi="Belum ada barang di rak toko ini."
            aksi={
              <Link href={`/umkm/titipan/antar?mitra=${data.kemitraanId}`} className={kelasTombol("utama")}>
                <Ikon nama="paket" />
                Antar barang
              </Link>
            }
          />
        </>
      ) : (
        <FormHitung aksi={kirimHitungSisa} kemitraanId={data.kemitraanId} namaToko={data.namaToko} produk={data.produk} />
      )}
    </main>
  );
}
