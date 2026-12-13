import type { Metadata } from "next";
import { HalamanVerifikasi } from "@/components/verifikasi/halaman-verifikasi";
import { wajibPeran } from "@/server/auth/sesi";
import { statusVerifikasiSaya } from "@/server/verifikasi/queries";

export const metadata: Metadata = { title: "Verifikasi akun · TitipJual" };

export default async function HalamanVerifikasiToko() {
  const pengguna = await wajibPeran("toko");
  const status = await statusVerifikasiSaya(pengguna);
  return <HalamanVerifikasi peran="toko" status={status} />;
}
