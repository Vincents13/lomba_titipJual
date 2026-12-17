"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ikon, type NamaIkon } from "@/components/ui/ikon";
import { Logo } from "@/components/ui/logo";
import { gabung } from "@/components/ui/gaya";

type Peran = "umkm" | "toko";

type Menu = {
  nama: string;
  namaPendek: string;
  href: string;
  ikon: NamaIkon;
  tersedia?: boolean;
};

// Menu utama alur v2 (SERAH-TERIMA bagian 3). Menu lain ada di menu akun (ikon di kepala).
const MENU_UMKM: Menu[] = [
  { nama: "Beranda", namaPendek: "Beranda", href: "/umkm", ikon: "beranda", tersedia: true },
  { nama: "Cari toko", namaPendek: "Cari", href: "/umkm/cari", ikon: "cari", tersedia: true },
  { nama: "Tagihan", namaPendek: "Tagihan", href: "/umkm/tagihan", ikon: "uang", tersedia: true },
  { nama: "Laporan", namaPendek: "Laporan", href: "/umkm/laporan", ikon: "grafik", tersedia: true },
  { nama: "Riwayat", namaPendek: "Riwayat", href: "/umkm/riwayat", ikon: "jam", tersedia: true },
];

const MENU_TOKO: Menu[] = [
  // Sama dengan UMKM: menu yang dipakai tiap hari ada di navigasi bawah HP. Profil toko jarang diubah,
  // jadi pindah ke menu tambahan (sidebar laptop dan halaman Akun di HP).
  { nama: "Beranda", namaPendek: "Beranda", href: "/toko", ikon: "beranda", tersedia: true },
  { nama: "Cari produk", namaPendek: "Cari", href: "/toko/cari", ikon: "cari", tersedia: true },
  { nama: "Tagihan", namaPendek: "Tagihan", href: "/toko/tagihan", ikon: "uang", tersedia: true },
  { nama: "Laporan", namaPendek: "Laporan", href: "/toko/laporan", ikon: "grafik", tersedia: true },
  { nama: "Riwayat", namaPendek: "Riwayat", href: "/toko/riwayat", ikon: "jam", tersedia: true },
];

// titik: jalur menu yang diberi titik merah karena ada pengajuan atau usulan yang menunggu tanggapan.
export function NavigasiAplikasi({ peran, titik = [] }: { peran: Peran; titik?: string[] }) {
  const pathname = usePathname();
  const menu = peran === "umkm" ? MENU_UMKM : MENU_TOKO;

  const menuTambahan: Menu[] = peran === "umkm"
    ? [{ nama: "Produk saya", namaPendek: "Produk", href: "/umkm/akun/produk", ikon: "paket", tersedia: true },
       { nama: "Toko mandiri", namaPendek: "Mandiri", href: "/umkm/toko-mandiri", ikon: "toko", tersedia: true },
       { nama: "Akun", namaPendek: "Akun", href: "/umkm/akun", ikon: "akun", tersedia: true },
       { nama: "Bantuan", namaPendek: "Bantuan", href: "/bantuan", ikon: "bantuan", tersedia: true }]
    : [{ nama: "Profil toko", namaPendek: "Profil", href: "/toko/profil", ikon: "toko", tersedia: true },
       { nama: "Akun", namaPendek: "Akun", href: "/toko/akun", ikon: "akun", tersedia: true },
       { nama: "Bantuan", namaPendek: "Bantuan", href: "/bantuan", ikon: "bantuan", tersedia: true }];

  function aktif(href: string) {
    if (href === `/${peran}`) {
      return pathname === href;
    }
    if (href === `/${peran}/akun`) return pathname === href;

    return pathname === href || pathname.startsWith(`${href}/`);
  }

  function renderMenu(item: Menu, mobile: boolean) {
    const isAktif = aktif(item.href);

    const kelas = gabung(
      "flex min-h-12 items-center rounded-xl",
      "transition-colors",
      "focus-visible:outline-2 focus-visible:outline-aksen",
      mobile
        ? "flex-col justify-center gap-1 px-1 py-2 text-[11px]"
        : "gap-3 px-4 text-sm font-medium",
      isAktif ? "bg-aksen-lembut text-aksen-tua" : "text-redup hover:bg-krem",
      !item.tersedia && "cursor-not-allowed opacity-50",
    );

    const adaTitik = titik.includes(item.href);
    const isi = (
      <>
        <span className="relative inline-flex">
          <Ikon nama={item.ikon} ukuran={22} />
          {adaTitik && (
            <span aria-hidden className="absolute -top-0.5 -right-1 size-2.5 rounded-full bg-bahaya ring-2 ring-white" />
          )}
        </span>
        <span>{mobile ? item.namaPendek : item.nama}</span>
        {adaTitik && <span className="sr-only">(ada yang menunggu tanggapanmu)</span>}
      </>
    );

    if (!item.tersedia) {
      return (
        <span
          key={item.href}
          className={kelas}
          aria-disabled="true"
          title="Fitur sedang dikembangkan"
        >
          {isi}
        </span>
      );
    }

    return (
      <Link
        key={item.href}
        href={item.href}
        className={kelas}
        aria-current={isAktif ? "page" : undefined}
      >
        {isi}
      </Link>
    );
  }

  return (
    <>
      {/* Sidebar untuk laptop dan desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-56 flex-col overflow-y-auto border-r border-garis bg-white p-4 lg:flex">
        <Link href={`/${peran}`} className="mb-8 px-2 py-2">
          <Logo kecil />
        </Link>

        <nav className="flex flex-col gap-2" aria-label="Navigasi utama">
          {menu.map((item) => renderMenu(item, false))}
          <div className="my-1 border-t border-garis" />
          {menuTambahan.map((item) => renderMenu(item, false))}
        </nav>

        <div className="mt-auto border-t border-garis px-3 pt-4">
          <p className="text-xs text-redup">
            Ruang kerja {peran === "umkm" ? "UMKM" : "Toko"}
          </p>
        </div>
      </aside>

      {/* Bottom navigation untuk HP dan tablet */}
      <nav
        aria-label="Navigasi utama mobile"
        className={gabung("fixed inset-x-0 bottom-0 z-30 grid gap-1 border-t border-garis bg-white px-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] lg:hidden", menu.length === 5 ? "grid-cols-5" : "grid-cols-4")}
      >
        {menu.map((item) => renderMenu(item, true))}
      </nav>
    </>
  );
}
