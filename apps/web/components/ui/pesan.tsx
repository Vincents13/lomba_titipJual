import type { ReactNode } from "react";
import { Ikon } from "./ikon";
import { gabung } from "./gaya";

type Jenis = "galat" | "sukses" | "info";

const GAYA: Record<Jenis, string> = {
  galat: "bg-bahaya-latar text-bahaya",
  sukses: "bg-sukses-latar text-sukses",
  info: "bg-aksen-lembut text-aksen-lembut-teks",
};

// Kotak pesan di atas atau di bawah form. Galat diumumkan pembaca layar (role="alert").
export function Pesan({ jenis, children, className }: { jenis: Jenis; children: ReactNode; className?: string }) {
  return (
    <div
      role={jenis === "galat" ? "alert" : "status"}
      className={gabung("flex items-start gap-2.5 rounded-xl p-3.5 text-sm leading-5 font-medium", GAYA[jenis], className)}
    >
      <Ikon nama={jenis === "sukses" ? "centang" : "peringatan"} className="mt-px shrink-0" />
      <div>{children}</div>
    </div>
  );
}
