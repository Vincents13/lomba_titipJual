import type { ReactNode } from "react";
import { gabung } from "@/components/ui/gaya";

export type NadaLencana = "sukses" | "tunggu" | "bahaya" | "netral" | "aksen";

const GAYA: Record<NadaLencana, string> = {
  sukses: "bg-sukses-latar text-sukses",
  tunggu: "bg-tunggu-latar text-tunggu",
  bahaya: "bg-bahaya-latar text-bahaya",
  netral: "bg-krem text-redup ring-1 ring-garis ring-inset",
  aksen: "bg-aksen-lembut text-aksen-lembut-teks",
};

// Label status kecil (Aktif, Menunggu, Ditolak, ...). Warna selalu disertai teks.
export function Lencana({ nada, children, className }: { nada: NadaLencana; children: ReactNode; className?: string }) {
  return (
    <span
      className={gabung(
        "inline-flex min-h-6 items-center rounded-full px-2.5 text-xs leading-none font-bold whitespace-nowrap",
        GAYA[nada],
        className,
      )}
    >
      {children}
    </span>
  );
}
