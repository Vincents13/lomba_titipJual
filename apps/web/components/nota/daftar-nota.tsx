import Link from "next/link";
import { gabung } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { rupiah } from "@/lib/format/angka";
import { tanggalPendek } from "@/lib/format/tanggal";
import { tambahHari } from "@/lib/nota";
import type { FilterNota, PeranNota, RingkasNota } from "@/server/nota/queries";
import { LencanaNota } from "./lencana-nota";

export const CHIP_FILTER: Record<PeranNota, Array<{ nilai: FilterNota; label: string }>> = {
  umkm: [
    { nilai: "semua", label: "Semua" },
    { nilai: "menunggu", label: "Menunggu konfirmasi" },
    { nilai: "belum_dibayar", label: "Belum dibayar" },
    { nilai: "lunas", label: "Lunas" },
    { nilai: "terlambat", label: "Terlambat" },
  ],
  toko: [
    { nilai: "semua", label: "Semua" },
    { nilai: "menunggu", label: "Perlu dikonfirmasi" },
    { nilai: "belum_dibayar", label: "Belum dibayar" },
    { nilai: "lunas", label: "Lunas" },
    { nilai: "terlambat", label: "Terlambat" },
  ],
};

// "hari ini", "besok", atau tanggal pendek.
export function teksJatuhTempo(jatuhTempo: string, hariIni: string): string {
  if (jatuhTempo === hariIni) return "hari ini";
  if (jatuhTempo === tambahHari(hariIni, 1)) return "besok";
  return tanggalPendek(jatuhTempo);
}

export function ChipFilterNota({ dasar, aktif, peran }: { dasar: string; aktif: FilterNota; peran: PeranNota }) {
  return (
    <nav aria-label="Saring nota" className="-mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0">
      {CHIP_FILTER[peran].map((c) => {
        const dipilih = c.nilai === aktif;
        return (
          <Link
            key={c.nilai}
            href={c.nilai === "semua" ? dasar : `${dasar}?status=${c.nilai}`}
            aria-current={dipilih ? "page" : undefined}
            className={gabung(
              "inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm transition-colors",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen",
              dipilih
                ? "border-aksen bg-aksen-lembut font-semibold text-aksen-lembut-teks"
                : "border-garis bg-white font-medium text-tinta hover:bg-krem",
            )}
          >
            {c.label}
          </Link>
        );
      })}
    </nav>
  );
}

// Daftar nota (frame 08). HP: baris bertumpuk. Laptop: kolom pihak lain, nomor, jatuh tempo,
// status, dan total sejajar. `peran` hanya menentukan label; `dasar` adalah jalur detail nota.
export function DaftarNota({
  nota,
  hariIni,
  dasar,
  peran,
}: {
  nota: RingkasNota[];
  hariIni: string;
  dasar: string;
  peran: PeranNota;
}) {
  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-halus">
      <div
        className="hidden grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)] gap-4 border-b border-garis px-5 py-3 text-[13px] font-semibold text-redup lg:grid"
        aria-hidden="true"
      >
        <span>{peran === "umkm" ? "Toko" : "UMKM"}</span>
        <span>Nomor</span>
        <span>Jatuh tempo</span>
        <span>Status</span>
        <span className="text-right">Total</span>
      </div>
      <ul className="divide-y divide-garis">
        {nota.map((n) => {
          const jatuhTempo = n.status !== "lunas" && n.jatuhTempo ? teksJatuhTempo(n.jatuhTempo, hariIni) : null;
          return (
            <li key={n.id}>
              <Link
                href={`${dasar}/${n.id}`}
                className="flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-krem focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-aksen lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)] lg:items-center lg:gap-4 lg:px-5"
              >
                <span className="flex min-w-0 flex-1 items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-aksen-lembut text-aksen-tua">
                    <Ikon nama="nota" />
                  </span>
                  <span className="grid min-w-0 gap-1">
                    <span className="truncate text-[15px] font-bold">{n.namaMitra}</span>
                    <span className="text-[13px] text-redup lg:hidden">
                      {n.nomor}
                      {jatuhTempo && ` · Jatuh tempo ${jatuhTempo}`}
                    </span>
                    <span className="lg:hidden">
                      <LencanaNota status={n.statusTampil} peran={peran} />
                    </span>
                  </span>
                </span>
                <span className="hidden text-sm lg:block">{n.nomor}</span>
                <span className="hidden text-sm text-redup lg:block">{jatuhTempo ?? "—"}</span>
                <span className="hidden lg:block">
                  <LencanaNota status={n.statusTampil} peran={peran} />
                </span>
                <span className="shrink-0 text-right text-[15px] font-bold tabular-nums">{rupiah(n.total)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
