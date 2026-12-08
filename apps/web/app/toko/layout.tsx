import type { ReactNode } from "react";
import { wajibPeran } from "@/server/auth/sesi";

// Semua halaman /toko/... hanya untuk akun berperan toko. data-peran mengganti warna aksen.
export default async function LayoutToko({ children }: { children: ReactNode }) {
  await wajibPeran("toko");
  return <div data-peran="toko">{children}</div>;
}
