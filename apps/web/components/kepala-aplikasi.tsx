import Link from "next/link";
import { Ikon } from "@/components/ui/ikon";
import { Logo } from "@/components/ui/logo";
import { Lonceng } from "@/components/notifikasi/lonceng";
import { keluar } from "@/server/auth/actions";

// Kepala area login: nama usaha, lonceng notifikasi, dan ikon akun (HP) / tombol keluar (laptop).
export function KepalaAplikasi({
  area,
  nama,
  penggunaId,
  jumlahBelumDibaca,
  hrefNotifikasi,
}: {
  area: string;
  nama: string;
  penggunaId: string;
  jumlahBelumDibaca: number;
  hrefNotifikasi: string;
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-garis bg-white px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 lg:px-8 lg:py-3">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
        <Link
          href={area === "UMKM" ? "/umkm" : "/toko"}
          aria-label="TitipJual, beranda"
          className="shrink-0 lg:hidden"
        >
          <Logo kecil />
        </Link>

        <span className="hidden text-sm font-semibold text-redup lg:block">
          Ruang kerja {area}
        </span>
        <div className="flex min-w-0 items-center gap-1">
          <span className="min-w-0 truncate text-right text-sm">
            <span className="block truncate font-semibold">{nama}</span>
            <span className="block text-[13px] text-aksen-tua">{area}</span>
          </span>
          <Link
            href="/bantuan"
            aria-label="Pusat bantuan"
            title="Pusat bantuan"
            className="flex size-11 items-center justify-center rounded-xl text-redup hover:bg-krem hover:text-tinta focus-visible:outline-2 focus-visible:outline-aksen lg:hidden"
          >
            <Ikon nama="bantuan" />
          </Link>
          <Lonceng penggunaId={penggunaId} jumlahAwal={jumlahBelumDibaca} href={hrefNotifikasi} />
          {/* Menu akun: Produk saya, Toko mandiri, Cari produk, Profil, Keluar ada di halaman Akun. */}
          <Link
            href={area === "UMKM" ? "/umkm/akun" : "/toko/akun"}
            aria-label="Menu akun"
            className="flex size-11 items-center justify-center rounded-xl text-redup hover:bg-krem hover:text-tinta focus-visible:outline-2 focus-visible:outline-aksen lg:hidden"
          >
            <Ikon nama="akun" />
          </Link>
          {/* Di HP tombol keluar ada di halaman Akun, agar tidak tersentuh tanpa sengaja di samping lonceng. */}
          <form action={keluar} className="hidden lg:block">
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
  );
}
