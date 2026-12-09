import type { ReactNode } from "react";
import { gabung } from "./gaya";
import { Ikon, type NamaIkon } from "./ikon";

type Jenis = "netral" | "sukses" | "tunggu" | "bahaya" | "aksen";
const GAYA: Record<Jenis, string> = {
  netral: "bg-krem text-redup",
  sukses: "bg-sukses-latar text-sukses",
  tunggu: "bg-tunggu-latar text-tunggu",
  bahaya: "bg-bahaya-latar text-bahaya",
  aksen: "bg-aksen-lembut text-aksen-lembut-teks",
};

export function LencanaStatus({ children, jenis = "netral", ikon }: {
  children: ReactNode;
  jenis?: Jenis;
  ikon?: NamaIkon;
}) {
  return (
    <span className={gabung("inline-flex w-fit items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold", GAYA[jenis])}>
      {ikon && <Ikon nama={ikon} ukuran={16} className="shrink-0" />}
      {children}
    </span>
  );
}
