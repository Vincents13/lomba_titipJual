import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { TautanKembali } from "@/components/kemitraan/rincian-kontrak";
import { FormHitung } from "@/components/titipan/form-hitung";
import { Pesan } from "@/components/ui/pesan";
import { adalahUuid } from "@/lib/kemitraan/skema";
import { revisiHitungan } from "@/server/nota/actions";
import { ambilFormRevisi } from "@/server/nota/queries";

export const metadata: Metadata = { title: "Revisi hitungan · TitipJual" };

// Revisi hitungan memakai ulang form Hitung sisa dalam mode "revisi".
export default async function HalamanRevisiNota({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!adalahUuid(id)) notFound();
  const data = await ambilFormRevisi(id);
  if (data === null) notFound();
  if (data === "tidak_bisa") redirect(`/umkm/nota/${id}`);

  return (
    <main className="mx-auto grid max-w-5xl grid-cols-1 gap-4 px-4 pt-3 lg:px-8 lg:pt-6 lg:pb-10">
      <TautanKembali href={`/umkm/nota/${id}`}>Nota {data.nomor}</TautanKembali>
      <FormHitung
        mode="revisi"
        aksi={revisiHitungan}
        notaId={data.id}
        nomor={data.nomor}
        versi={data.versi}
        namaToko={data.namaToko}
        produk={data.produk}
        isianAwal={data.isian}
        totalSebelumnya={data.total}
        sebelumForm={
          data.alasanSanggah ? <Pesan jenis="galat">Toko menyanggah: {data.alasanSanggah}</Pesan> : undefined
        }
      />
    </main>
  );
}
