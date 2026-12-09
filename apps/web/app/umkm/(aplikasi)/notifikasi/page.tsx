import type { Metadata } from "next";
import { HalamanNotifikasi } from "@/components/notifikasi/halaman-notifikasi";
import { wajibPeran } from "@/server/auth/sesi";

export const metadata: Metadata = { title: "Notifikasi · TitipJual" };

export default async function HalamanNotifikasiUmkm() {
  await wajibPeran("umkm");
  return <HalamanNotifikasi beranda="/umkm" />;
}
