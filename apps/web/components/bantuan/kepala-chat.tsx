import Link from "next/link";
import type { ReactNode } from "react";
import { Ikon } from "@/components/ui/ikon";
import { LAYANAN_CS } from "@/lib/bantuan/layanan";

// Kepala ruang chat CS: siapa lawan bicaranya, apakah sedang jam layanan, dan tautan ke riwayat.
export function KepalaChat({ kembali, buka, kanan }: { kembali: { href: string; label: string }; buka: boolean; kanan?: ReactNode }) {
  return (
    <div className="grid gap-2">
      <Link href={kembali.href} className="inline-flex min-h-11 w-fit items-center text-sm font-semibold text-hijau-tua">← {kembali.label}</Link>
      <header className="flex flex-wrap items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-hijau text-white"><Ikon nama="chat" /></span>
        <div className="grid min-w-0 flex-1">
          <h1 className="text-xl font-bold">CS TitipJual</h1>
          <p className="flex items-center gap-1.5 text-[13px] text-redup">
            <span aria-hidden className={`size-2 rounded-full ${buka ? "bg-hijau" : "bg-samar"}`} />
            {buka ? "Jam layanan" : "Di luar jam layanan"} · {LAYANAN_CS.jam}
          </p>
        </div>
        {kanan}
      </header>
    </div>
  );
}
