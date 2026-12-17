import Link from "next/link";
import type { ReactNode } from "react";
import { Ikon, type NamaIkon } from "@/components/ui/ikon";
import { gabung, kelasTombol } from "@/components/ui/gaya";
import { LencanaTerverifikasi } from "@/components/ui/lencana-terverifikasi";
import { keluar } from "@/server/auth/actions";

export type BarisMenu = { href: string; ikon: NamaIkon; judul: string; keterangan?: string; lencana?: ReactNode };

// Satu baris menu di dalam kelompok (gaya daftar pengaturan: satu kartu, dipisah garis).
function Baris({ b }: { b: BarisMenu }) {
  return (
    <li>
      <Link href={b.href} className="flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-krem focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-aksen">
        <Ikon nama={b.ikon} className="shrink-0 text-aksen" />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{b.judul}</span>
          {b.keterangan && <span className="block text-sm text-redup">{b.keterangan}</span>}
        </span>
        {b.lencana}
        <Ikon nama="chevronKanan" className="shrink-0 text-samar" />
      </Link>
    </li>
  );
}

function Kelompok({ judul, baris, className }: { judul: string; baris: BarisMenu[]; className?: string }) {
  if (baris.length === 0) return null;
  return (
    <section aria-label={judul} className={gabung("grid gap-2", className)}>
      <h2 className="px-1 text-sm font-semibold text-redup">{judul}</h2>
      <ul className="divide-y divide-garis overflow-hidden rounded-2xl bg-white">
        {baris.map((b) => <Baris key={b.href} b={b} />)}
      </ul>
    </section>
  );
}

// Halaman Akun bersama UMKM dan toko. Menu yang sudah ada di sidebar laptop (mis. Produk saya,
// Tagihan) hanya tampil di HP, karena di HP menu itu tidak muat di navigasi bawah.
export function HalamanAkun({
  peran, namaUsaha, namaPemilik, lokasi, terverifikasi, ringkasan, hrefPublik, hrefUbah, menuHp, verifikasi,
}: {
  peran: "umkm" | "toko";
  namaUsaha: string;
  namaPemilik: string;
  lokasi: string;
  terverifikasi: boolean;
  ringkasan?: ReactNode;
  hrefPublik: string;
  hrefUbah: string;
  menuHp: BarisMenu[];
  verifikasi: BarisMenu;
}) {
  const inisial = namaUsaha.split(/\s+/).filter(Boolean).slice(0, 2).map((k) => k[0]?.toUpperCase()).join("") || "?";
  return (
    <main className="mx-auto grid w-full max-w-2xl gap-6 px-4 pt-4 pb-8 lg:px-8 lg:pt-8">
      <h1 className="text-2xl font-bold">Akun</h1>

      <section className="grid gap-4 rounded-2xl bg-white p-5">
        <div className="flex items-center gap-4">
          <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-full bg-hijau-lembut text-lg font-bold text-hijau-tua">{inisial}</span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-lg font-bold">{namaUsaha}</p>
              {terverifikasi && <LencanaTerverifikasi />}
            </div>
            <p className="text-sm text-redup">{peran === "umkm" ? "UMKM" : "Toko"} · {namaPemilik}</p>
            {lokasi && <p className="truncate text-sm text-redup">{lokasi}</p>}
          </div>
        </div>
        {ringkasan && <div className="border-t border-garis pt-3 text-sm">{ringkasan}</div>}
        <div className="grid grid-cols-2 gap-2">
          <Link href={hrefUbah} className={kelasTombol("utama", true, "min-h-11 text-sm")}>Ubah profil</Link>
          <Link href={hrefPublik} className={kelasTombol("garis", true, "min-h-11 text-sm")}>Lihat profil publik</Link>
        </div>
      </section>

      <Kelompok judul="Menu" baris={menuHp} className="lg:hidden" />
      <Kelompok judul="Keamanan" baris={[verifikasi]} />
      <Kelompok judul="Informasi" baris={[
        { href: "/privasi", ikon: "gembok", judul: "Kebijakan privasi" },
        { href: "/syarat", ikon: "dokumen", judul: "Syarat layanan" },
      ]} />

      <form action={keluar}>
        <button type="submit" className={kelasTombol("garisBahaya", true)}>Keluar</button>
      </form>
    </main>
  );
}
