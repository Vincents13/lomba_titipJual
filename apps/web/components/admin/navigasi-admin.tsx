"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { gabung } from "@/components/ui/gaya";

const MENU = [
  { href: "/admin", nama: "Ringkasan", kunci: null },
  { href: "/admin/verifikasi", nama: "Verifikasi", kunci: "verifikasi" },
  { href: "/admin/laporan", nama: "Laporan", kunci: "laporan" },
  { href: "/admin/bantuan", nama: "Bantuan", kunci: "bantuan" },
  { href: "/admin/pengaturan", nama: "Pengaturan", kunci: null },
] as const;

// Tab admin. Di HP tab bisa digeser ke samping; angka merah menunjukkan antrean.
export function NavigasiAdmin({ antrean }: { antrean: { verifikasi: number; laporan: number; bantuan: number } }) {
  const jalur = usePathname();
  return (
    <nav aria-label="Menu admin" className="sticky top-0 z-10 border-b border-garis bg-white">
      <ul className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-2 lg:px-6">
        {MENU.map((m) => {
          const aktif = m.href === "/admin" ? jalur === "/admin" : jalur.startsWith(m.href);
          const jumlah = m.kunci ? antrean[m.kunci] : 0;
          return (
            <li key={m.href} className="shrink-0">
              <Link
                href={m.href}
                aria-current={aktif ? "page" : undefined}
                className={gabung(
                  "flex min-h-12 items-center gap-1.5 border-b-[3px] px-3 text-sm font-semibold",
                  aktif ? "border-aksen text-tinta" : "border-transparent text-redup hover:text-tinta",
                )}
              >
                {m.nama}
                {jumlah > 0 && (
                  <span className="grid min-w-5 place-items-center rounded-full bg-bahaya px-1.5 text-xs leading-5 text-white">
                    <span className="sr-only">, </span>
                    {jumlah}
                    <span className="sr-only"> menunggu</span>
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
