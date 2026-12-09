import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HalamanDetailKemitraan } from "@/components/kemitraan/halaman-detail";
import { wajibPeran } from "@/server/auth/sesi";
import { ambilDetailKemitraan } from "@/server/kemitraan/queries";

export const metadata: Metadata = { title: "Kemitraan · TitipJual" };

export default async function HalamanDetailKemitraanUmkm({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ baru?: string }>;
}) {
  const pengguna = await wajibPeran("umkm");
  const { id } = await params;
  const { baru } = await searchParams;
  const detail = await ambilDetailKemitraan(id);
  if (!detail || detail.umkmId !== pengguna.id) notFound();

  return <HalamanDetailKemitraan detail={detail} pengguna={pengguna} baru={baru === "1"} />;
}
