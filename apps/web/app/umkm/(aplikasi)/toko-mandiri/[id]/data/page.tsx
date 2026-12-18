import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { TautanKembali } from "@/components/kemitraan/rincian-kontrak";
import { wajibPeran } from "@/server/auth/sesi";
import { ambilKemitraanMandiri } from "@/server/toko-mandiri/queries";
import { FormDataToko } from "./form-data-toko";

export const metadata: Metadata = { title: "Ubah data toko · TitipJual" };

export default async function HalamanUbahDataToko({ params }: { params: Promise<{ id: string }> }) {
  await wajibPeran("umkm");
  const { id } = await params;
  const k = await ambilKemitraanMandiri(id);
  if (!k) notFound();
  if (k.status !== "aktif") redirect(`/umkm/kemitraan/${id}`);

  return (
    <main className="mx-auto grid max-w-3xl grid-cols-1 gap-4 px-4 pt-3 lg:px-8 lg:pt-6 lg:pb-10">
      <TautanKembali href={`/umkm/kemitraan/${id}?dari=toko-mandiri`}>Kembali ke {k.toko.nama}</TautanKembali>
      <h1 className="text-2xl leading-8 font-bold tracking-[-0.3px]">Ubah data toko</h1>
      <FormDataToko
        kemitraanId={k.id}
        tokoMandiriId={k.toko.id}
        awal={{
          namaToko: k.toko.nama,
          namaPemilik: k.toko.namaPemilik,
          noWa: k.toko.noWa,
          alamat: k.toko.alamat,
          catatanToko: k.toko.catatan,
        }}
        sudahAdaLokasi={k.toko.adaLokasi}
      />
    </main>
  );
}
