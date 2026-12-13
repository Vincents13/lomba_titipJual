import type { Metadata } from "next";
import { HalamanVerifikasi } from "@/components/verifikasi/halaman-verifikasi";
import { wajibPeran } from "@/server/auth/sesi";
import { statusVerifikasiSaya } from "@/server/verifikasi/queries";

export const metadata: Metadata = { title: "Verifikasi akun · TitipJual" };

export default async function HalamanVerifikasiUmkm() {
  const pengguna = await wajibPeran("umkm");
  const status = await statusVerifikasiSaya(pengguna);
  return <HalamanVerifikasi peran="umkm" status={status} />;
}
