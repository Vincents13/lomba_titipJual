import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HalamanDetailKemitraan } from "@/components/kemitraan/halaman-detail";
import { wajibPeran } from "@/server/auth/sesi";
import { ambilDetailKemitraan } from "@/server/kemitraan/queries";

export const metadata: Metadata = { title: "Pengajuan titip · TitipJual" };

export default async function HalamanDetailPengajuanToko({ params }: { params: Promise<{ id: string }> }) {
  const pengguna = await wajibPeran("toko");
  const { id } = await params;
  const detail = await ambilDetailKemitraan(id);
  if (!detail || detail.tokoId !== pengguna.id) notFound();

  return <HalamanDetailKemitraan detail={detail} pengguna={pengguna} />;
}
