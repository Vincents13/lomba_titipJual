import { notFound } from "next/navigation";
import { DetailMitra } from "@/components/alur/detail-mitra";
import { adalahUuid } from "@/lib/kemitraan/skema";
import { detailMitra } from "@/server/alur/mitra";

export default async function MitraToko({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!adalahUuid(id)) notFound();
  const data = await detailMitra("toko", id);
  if (!data) notFound();
  return <DetailMitra data={data} peran="toko" />;
}
