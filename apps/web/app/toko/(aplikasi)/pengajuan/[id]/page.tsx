import { notFound } from "next/navigation";
import { DetailMitra } from "@/components/alur/detail-mitra";
import { adalahUuid } from "@/lib/kemitraan/skema";
import { bacaAsal, tautanAsal } from "@/lib/navigasi/asal";
import { detailMitra } from "@/server/alur/mitra";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Detail mitra · TitipJual" };

export default async function MitraToko({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ dari?: string }>;
}) {
  const [{ id }, { dari }] = await Promise.all([params, searchParams]);
  if (!adalahUuid(id)) notFound();
  const data = await detailMitra("toko", id);
  if (!data) notFound();
  return <DetailMitra data={data} peran="toko" kembali={tautanAsal("toko", bacaAsal(dari), "beranda")} />;
}
