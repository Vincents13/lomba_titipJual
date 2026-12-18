"use client";

import { useState } from "react";
import { Ikon } from "@/components/ui/ikon";
import { gabung } from "@/components/ui/gaya";

// Kotak jumlah barang dengan tombol − dan + (48 × 48 px) dan angka yang bisa diketik.
// Ketikan di luar batas dijepit ke min/max (PANDUAN-UIUX 5.2).
export function JumlahBarang({
  label, nilai, onChange, min = 0, max = 100000, ringkas = false, id,
}: {
  label: string;
  nilai: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  ringkas?: boolean;
  id?: string;
}) {
  const [ketikan, setKetikan] = useState<string | null>(null);
  const tombol =
    "grid size-12 shrink-0 place-items-center rounded-xl border border-garis-isian bg-white text-tinta " +
    "hover:bg-krem disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-aksen-tua";

  function ketik(teks: string) {
    const digit = teks.replace(/[^0-9]/g, "").slice(0, 6);
    if (digit === "") {
      setKetikan("");
      return;
    }
    const n = Math.min(max, Math.max(min, Number(digit)));
    setKetikan(n === Number(digit) ? digit : String(n));
    onChange(n);
  }

  return (
    <div className="grid gap-1.5">
      <span className={gabung("text-sm font-semibold", ringkas && "text-[13px]")}>{label}</span>
      <div role="group" aria-label={label} className="flex items-center gap-2">
        <button type="button" className={tombol} aria-label={`Kurangi ${label}`} disabled={nilai <= min}
          onClick={() => onChange(Math.max(min, nilai - 1))}>
          <Ikon nama="kurang" ukuran={20} />
        </button>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          aria-label={label}
          value={ketikan ?? String(nilai)}
          onChange={(e) => ketik(e.currentTarget.value)}
          onFocus={(e) => e.currentTarget.select()}
          onBlur={() => setKetikan(null)}
          className="h-12 w-full min-w-12 rounded-xl border border-garis-isian bg-white text-center text-lg font-bold tabular-nums outline-none focus:ring-2 focus:ring-aksen-tua"
        />
        <button type="button" className={tombol} aria-label={`Tambah ${label}`} disabled={nilai >= max}
          onClick={() => onChange(Math.min(max, nilai + 1))}>
          <Ikon nama="tambah" ukuran={20} />
        </button>
        <output aria-live="polite" className="sr-only">{nilai}</output>
      </div>
    </div>
  );
}

// Kotak rupiah dengan awalan "Rp" dan pemisah ribuan otomatis.
export function KotakRupiah({
  label, nilai, onChange, galat, id, petunjuk,
}: {
  label: string;
  nilai: number;
  onChange: (n: number) => void;
  galat?: string | null;
  id: string;
  petunjuk?: string;
}) {
  const teks = nilai > 0 ? new Intl.NumberFormat("id-ID").format(nilai) : "";
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">{label}</label>
      <div className={gabung(
        "flex h-12 items-center rounded-xl border bg-white px-3 focus-within:ring-2",
        galat ? "border-bahaya focus-within:ring-bahaya/30" : "border-garis-isian focus-within:ring-aksen-tua",
      )}>
        <span aria-hidden className="mr-1.5 shrink-0 whitespace-nowrap text-redup">Rp</span>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          pattern="[0-9.]*"
          value={teks}
          aria-invalid={galat ? true : undefined}
          aria-describedby={galat ? `${id}-galat` : petunjuk ? `${id}-petunjuk` : undefined}
          onChange={(e) => onChange(Number(e.currentTarget.value.replace(/[^0-9]/g, "").slice(0, 9) || 0))}
          className="h-full min-w-0 flex-1 bg-transparent text-base font-semibold tabular-nums outline-none"
        />
      </div>
      {galat ? (
        <p id={`${id}-galat`} className="flex items-start gap-1.5 text-[13px] font-semibold text-bahaya">
          <Ikon nama="peringatan" ukuran={16} className="mt-px shrink-0" />
          {galat}
        </p>
      ) : petunjuk ? (
        <p id={`${id}-petunjuk`} className="text-[13px] text-redup">{petunjuk}</p>
      ) : null}
    </div>
  );
}

// Batang persen laku sederhana (tanpa pustaka grafik).
export function BatangPersen({ persen, label }: { persen: number; label?: string }) {
  const p = Math.max(0, Math.min(100, persen));
  return (
    <div className="flex items-center gap-2" aria-label={label ?? `${p}% laku`}>
      <div className="h-2 w-full overflow-hidden rounded-full bg-netral-latar">
        <div className="h-full rounded-full bg-aksen" style={{ width: `${p}%` }} />
      </div>
    </div>
  );
}
