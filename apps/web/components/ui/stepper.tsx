"use client";

import { useId } from "react";
import { Ikon } from "./ikon";

type Props = {
  label: string;
  nilai: number;
  onChange: (nilai: number) => void;
  min?: number;
  max?: number;
  name?: string;
  disabled?: boolean;
};

// Controlled component: batas stok gabungan ditentukan oleh form pemanggil.
// Server tetap wajib memvalidasi jumlah sebelum menyimpan transaksi.
export function Stepper({ label, nilai, onChange, min = 0, max = Number.MAX_SAFE_INTEGER, name, disabled = false }: Props) {
  const id = useId();
  const kelas = "grid size-14 place-items-center rounded-xl text-tinta hover:bg-garis disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-aksen";

  return (
    <div className="grid gap-2">
      <span id={id} className="text-sm font-semibold">{label}</span>
      <div role="group" aria-labelledby={id} className="grid grid-cols-[56px_minmax(0,1fr)_56px] items-center rounded-xl bg-krem">
        <button type="button" className={kelas} aria-label={`Kurangi ${label}`} disabled={disabled || nilai <= min} onClick={() => onChange(Math.max(min, nilai - 1))}>
          <Ikon nama="kurang" ukuran={24} />
        </button>
        <output aria-live="polite" className="text-center text-[32px] font-extrabold tabular-nums">{nilai}</output>
        <button type="button" className={kelas} aria-label={`Tambah ${label}`} disabled={disabled || nilai >= max} onClick={() => onChange(Math.min(max, nilai + 1))}>
          <Ikon nama="tambah" ukuran={24} />
        </button>
      </div>
      {name && <input type="hidden" name={name} value={nilai} disabled={disabled} />}
    </div>
  );
}
