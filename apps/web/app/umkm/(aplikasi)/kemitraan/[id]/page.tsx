import { notFound } from "next/navigation";
import { bacaAsal, tautanAsal } from "@/lib/navigasi/asal";
import { DetailMitra } from "@/components/alur/detail-mitra";
import { adalahUuid } from "@/lib/kemitraan/skema";
import { detailMitra } from "@/server/alur/mitra";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Detail mitra · TitipJual" };

export default async function MitraUmkm({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ baru?: string; dari?: string }> }) {
  const [{ id }, { baru, dari }] = await Promise.all([params, searchParams]);
  if (!adalahUuid(id)) notFound();
  const data = await detailMitra("umkm", id);
  if (!data) notFound();
  return <DetailMitra data={data} peran="umkm" baru={!!baru} kembali={tautanAsal("umkm", bacaAsal(dari), "beranda")} />;
}
