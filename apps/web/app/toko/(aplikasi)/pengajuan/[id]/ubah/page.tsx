import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HalamanUbahKontrak } from "@/components/kemitraan/halaman-ubah";
import { wajibPeran } from "@/server/auth/sesi";
import { ambilDetailKemitraan, produkAktifUmkm } from "@/server/kemitraan/queries";

export const metadata: Metadata = { title: "Usulkan perubahan · TitipJual" };

export default async function HalamanUbahKontrakToko({ params }: { params: Promise<{ id: string }> }) {
  const pengguna = await wajibPeran("toko");
  const { id } = await params;
  const detail = await ambilDetailKemitraan(id);
  if (!detail || detail.tokoId !== pengguna.id) notFound();

  return <HalamanUbahKontrak detail={detail} pengguna={pengguna} produkAktif={await produkAktifUmkm(detail.umkmId)} />;
}
