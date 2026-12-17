import { LABEL_JENIS_TOKO, type JenisToko } from "@/lib/profil/pilihan";
import Link from "next/link";
import type { ReactNode } from "react";
import { Ikon } from "@/components/ui/ikon";
import { Logo } from "@/components/ui/logo";
import { gabung, kelasTombol } from "@/components/ui/gaya";
import type { Pengguna } from "@/server/auth/sesi";
import type { PenilaianProduk, PenilaianToko } from "@/server/alur/jelajah";

export function KerangkaPublik({ pengguna, children }: { pengguna: Pengguna | null; children: ReactNode }) {
  const beranda = pengguna?.peran ? `/${pengguna.peran}` : null;
  return (
    <div className="min-h-dvh bg-krem">
      <header className="sticky top-0 z-20 border-b border-garis bg-white">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-4 py-2 lg:px-8">
          <Link href="/" aria-label="TitipJual, halaman awal"><Logo kecil /></Link>
          <nav className="flex items-center gap-1" aria-label="Navigasi publik">
            <Link href="/jelajah" className="inline-flex min-h-11 items-center px-3 text-sm font-semibold text-redup hover:text-tinta">Jelajah</Link>
            <Link href="/bantuan" className="hidden min-h-11 items-center px-3 text-sm font-semibold text-redup hover:text-tinta sm:inline-flex">Bantuan</Link>
            {beranda ? (
              <Link href={beranda} className={kelasTombol("utama", false, "min-h-11 px-4 text-sm")}>Ruang kerjaku</Link>
            ) : (
              <>
                <Link href="/masuk" className="inline-flex min-h-11 items-center px-3 text-sm font-semibold">Masuk</Link>
                <Link href="/daftar" className={kelasTombol("utama", false, "min-h-11 px-4 text-sm")}>Daftar</Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="mx-auto grid w-full max-w-[1200px] gap-4 px-4 pt-4 pb-10 lg:px-8 lg:pt-8">{children}</main>
      <footer className="border-t border-garis bg-white">
        <nav aria-label="Informasi" className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-1 px-4 py-3 text-sm text-redup lg:px-8">
          <span className="mr-auto py-2">© 2026 TitipJual</span>
          <Link href="/bantuan" className="inline-flex min-h-11 items-center px-2 hover:text-tinta">Pusat bantuan</Link>
          <Link href="/privasi" className="inline-flex min-h-11 items-center px-2 hover:text-tinta">Kebijakan Privasi</Link>
          <Link href="/syarat" className="inline-flex min-h-11 items-center px-2 hover:text-tinta">Syarat Layanan</Link>
        </nav>
      </footer>
    </div>
  );
}

function Nilai({ label, nilai }: { label: string; nilai: string }) {
  return (
    <div className="grid gap-0.5 rounded-xl bg-krem px-3 py-2">
      <span className="text-[12px] text-redup">{label}</span>
      <strong className="tabular-nums">{nilai}</strong>
    </div>
  );
}

const persen = (n: number | null | undefined) => (n === null || n === undefined ? "-" : `${n}%`);

export function NilaiToko({ nilai, ringkas = false }: { nilai: PenilaianToko | null; ringkas?: boolean }) {
  if (!nilai?.cukup) {
    return <p className="text-sm text-redup">Belum cukup data{nilai ? ` (${nilai.kunjungan} kunjungan, ${nilai.jumlahUmkm} UMKM)` : ""}.</p>;
  }
  if (ringkas) return <p className="text-sm"><strong>{persen(nilai.persenLaku)}</strong> laku · bayar tepat waktu <strong>{persen(nilai.persenTepat)}</strong></p>;
  return (
    <div className="grid grid-cols-3 gap-2">
      <Nilai label="Barang laku" nilai={persen(nilai.persenLaku)} />
      <Nilai label="Bayar tepat waktu" nilai={persen(nilai.persenTepat)} />
      <Nilai label="UMKM bertahan" nilai={String(nilai.umkmBertahan)} />
    </div>
  );
}

export function NilaiProduk({ nilai, ringkas = false }: { nilai: PenilaianProduk | null; ringkas?: boolean }) {
  if (!nilai?.cukup) return <p className="text-sm text-redup">Belum cukup data{nilai ? ` (${nilai.kunjungan} kunjungan)` : ""}.</p>;
  if (ringkas) return <p className="text-sm"><strong>{persen(nilai.persenLaku)}</strong> laku · {nilai.lakuPerMinggu ?? "-"}/minggu per toko</p>;
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <Nilai label="Barang laku" nilai={persen(nilai.persenLaku)} />
      <Nilai label="Laku per minggu per toko" nilai={String(nilai.lakuPerMinggu ?? "-")} />
      <Nilai label="Toko lanjut" nilai={String(nilai.tokoLanjut)} />
      <Nilai label="Ambil sisa tepat waktu" nilai={persen(nilai.persenTepatAmbil)} />
      {nilai.perJenis.length > 0 && (
        <p className="col-span-2 text-[13px] text-redup sm:col-span-4">
          Laku di toko sejenis:{" "}
          {nilai.perJenis.map((j) => `${LABEL_JENIS_TOKO[j.jenis as JenisToko] ?? j.jenis} ${j.persen}%`).join(", ")}
        </p>
      )}
    </div>
  );
}

export function Foto({ url, alt, ikon, className }: { url: string | null; alt: string; ikon: "toko" | "paket"; className?: string }) {
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt={alt} loading="lazy" className={gabung("object-cover", className)} />
  ) : (
    <div className={gabung("grid place-items-center bg-netral-latar text-samar", className)}><Ikon nama={ikon} ukuran={32} /></div>
  );
}

export function LabelMerintis() {
  return <span className="inline-flex w-fit items-center rounded-lg bg-matahari px-2 py-0.5 text-xs font-bold text-matahari-teks">Sedang Merintis</span>;
}
