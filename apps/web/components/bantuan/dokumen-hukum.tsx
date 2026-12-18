import Link from "next/link";
import type { ReactNode } from "react";

// Kerangka halaman Kebijakan Privasi dan Syarat Layanan: satu kolom teks yang nyaman dibaca,
// daftar isi di atas, dan tautan ke dokumen pasangannya.
export function DokumenHukum({ judul, berlaku, ringkas, isi, pasangan, children }: {
  judul: string;
  berlaku: string;
  ringkas: string;
  isi: Array<[string, string]>;
  pasangan: { href: string; nama: string };
  children: ReactNode;
}) {
  return (
    <article className="mx-auto grid w-full max-w-[70ch] gap-6 rounded-2xl bg-white px-5 py-6 lg:px-10 lg:py-10">
      <header className="grid gap-2">
        <h1 className="text-[28px] leading-9 font-bold">{judul}</h1>
        <p className="text-sm text-redup">Berlaku sejak {berlaku}</p>
        <p className="text-[15px] leading-relaxed">{ringkas}</p>
      </header>
      <nav aria-label="Daftar isi" className="rounded-xl bg-krem px-4 py-3">
        <ol className="grid list-decimal gap-1 pl-5 text-sm">
          {isi.map(([id, nama]) => <li key={id}><a href={`#${id}`} className="text-hijau-tua underline underline-offset-2">{nama}</a></li>)}
        </ol>
      </nav>
      <div className="grid gap-6 text-[15px] leading-relaxed [&_h2]:scroll-mt-24 [&_h2]:text-lg [&_h2]:font-bold [&_li]:pl-1 [&_section]:grid [&_section]:gap-2 [&_ul]:grid [&_ul]:list-disc [&_ul]:gap-1 [&_ul]:pl-5">
        {children}
      </div>
      <footer className="border-t border-garis pt-4 text-sm text-redup">
        Baca juga <Link href={pasangan.href} className="font-semibold text-hijau-tua underline">{pasangan.nama}</Link>. Pertanyaan tentang dokumen ini bisa dikirim lewat{" "}
        <Link href="/bantuan/chat?topik=akun" className="font-semibold text-hijau-tua underline">chat CS</Link>.
      </footer>
    </article>
  );
}
