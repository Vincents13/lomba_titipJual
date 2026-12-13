import type { Metadata } from "next";
import type { ReactNode } from "react";
import { NavigasiAdmin } from "@/components/admin/navigasi-admin";
import { Ikon } from "@/components/ui/ikon";
import { Logo } from "@/components/ui/logo";
import { keluar } from "@/server/auth/actions";
import { wajibAdmin } from "@/server/auth/sesi";
import { antreanAdmin } from "@/server/admin/queries";

export const metadata: Metadata = { title: "Panel admin · TitipJual", robots: { index: false } };

// Area admin. Halaman dan Server Action-nya memeriksa is_admin sendiri; database menolak
// pemanggil bukan admin di setiap fungsi (privat.wajib_admin).
export default async function LayoutAdmin({ children }: { children: ReactNode }) {
  const pengguna = await wajibAdmin();
  const antrean = await antreanAdmin();

  return (
    <div className="min-h-dvh bg-krem">
      <header className="border-b border-garis bg-white px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 lg:px-6 lg:py-3">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <span className="flex min-w-0 items-center gap-2">
            <Logo kecil />
            <span className="rounded-md bg-tinta px-2 py-0.5 text-xs font-bold text-white">Admin</span>
          </span>
          <div className="flex min-w-0 items-center gap-1">
            <span className="min-w-0 truncate text-sm font-semibold">{pengguna.nama}</span>
            <form action={keluar}>
              <button
                type="submit"
                aria-label="Keluar"
                className="flex size-11 items-center justify-center rounded-xl text-redup hover:bg-krem hover:text-tinta focus-visible:outline-2 focus-visible:outline-aksen"
              >
                <Ikon nama="keluar" />
              </button>
            </form>
          </div>
        </div>
      </header>
      <NavigasiAdmin antrean={antrean} />
      <main className="mx-auto grid max-w-5xl grid-cols-1 gap-4 px-4 py-5 lg:px-6">{children}</main>
    </div>
  );
}
