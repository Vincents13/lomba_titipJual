import type { ReactNode } from "react";
import { Ikon, type NamaIkon } from "./ikon";

export function KeadaanKosong({ ikon, judul, deskripsi, aksi }: {
  ikon: NamaIkon;
  judul: string;
  deskripsi: ReactNode;
  aksi?: ReactNode;
}) {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl bg-krem px-5 py-8 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-aksen-lembut text-aksen-tua">
        <Ikon nama={ikon} ukuran={28} />
      </span>
      <h2 className="text-lg font-bold">{judul}</h2>
      <p className="max-w-sm text-sm leading-6 text-redup">{deskripsi}</p>
      {aksi && <div className="mt-2">{aksi}</div>}
    </div>
  );
}
