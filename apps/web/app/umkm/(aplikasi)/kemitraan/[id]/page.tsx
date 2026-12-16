import { notFound } from "next/navigation";
import { DetailMitra } from "@/components/alur/detail-mitra";
import { adalahUuid } from "@/lib/kemitraan/skema";
import { detailMitra } from "@/server/alur/mitra";

export default async function MitraUmkm({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ baru?: string }> }) {
  const [{ id }, { baru }] = await Promise.all([params, searchParams]);
  if (!adalahUuid(id)) notFound();
  const data = await detailMitra("umkm", id);
  if (!data) notFound();
  return <DetailMitra data={data} peran="umkm" baru={!!baru} />;
}
