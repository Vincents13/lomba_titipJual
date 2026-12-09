import type { ReactNode } from "react";
import { wajibPeran } from "@/server/auth/sesi";

// Semua halaman /umkm/... hanya untuk akun berperan umkm. data-peran mengganti warna aksen.
export default async function LayoutUmkm({ children }: { children: ReactNode }) {
  await wajibPeran("umkm");
  return <div data-peran="umkm">{children}</div>;
}
