"use client";

import { useId, useState } from "react";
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
// Angka di tengah bisa diketik langsung (misalnya 40 bungkus) supaya tidak perlu menekan +
// puluhan kali; tombol −/+ tetap untuk koreksi kecil. Ketikan di luar batas dijepit ke min/max.
export function Stepper({ label, nilai, onChange, min = 0, max = Number.MAX_SAFE_INTEGER, name, disabled = false }: Props) {
  const id = useId();
  const kelas = "grid size-14 place-items-center rounded-xl text-tinta hover:bg-garis disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-aksen";
  // Teks sementara selama mengetik (boleh kosong); null berarti ikut nilai dari pemanggil.
  const [ketikan, setKetikan] = useState<string | null>(null);

  function ketik(teks: string) {
    const angka = teks.replace(/[^0-9]/g, "").slice(0, 7);
    if (angka === "") {
      setKetikan("");
      return;
    }
    const n = Math.min(max, Math.max(min, Number(angka)));
    // Langsung tampilkan angka yang dijepit (misalnya ketik 50 saat rak berisi 38 → 38).
    setKetikan(n === Number(angka) ? angka : String(n));
    onChange(n);
  }

  return (
    <div className="grid gap-2">
      <span id={id} className="text-sm font-semibold">{label}</span>
      <div role="group" aria-labelledby={id} className="grid grid-cols-[56px_minmax(0,1fr)_56px] items-center rounded-xl bg-krem">
        <button type="button" className={kelas} aria-label={`Kurangi ${label}`} disabled={disabled || nilai <= min} onClick={() => onChange(Math.max(min, nilai - 1))}>
          <Ikon nama="kurang" ukuran={24} />
        </button>
        <input
          type="text"
          inputMode="numeric"
          aria-label={label}
          disabled={disabled}
          value={ketikan ?? String(nilai)}
          onChange={(e) => ketik(e.currentTarget.value)}
          onFocus={(e) => e.currentTarget.select()}
          onBlur={() => setKetikan(null)}
          className="w-full min-w-0 rounded-lg bg-transparent text-center text-[32px] font-extrabold tabular-nums outline-none focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-aksen/30 disabled:opacity-60"
        />
        <button type="button" className={kelas} aria-label={`Tambah ${label}`} disabled={disabled || nilai >= max} onClick={() => onChange(Math.min(max, nilai + 1))}>
          <Ikon nama="tambah" ukuran={24} />
        </button>
        {/* Pembaca layar mengumumkan angka baru saat −/+ ditekan (kolom ketik tidak diumumkan).
            Juga dibaca tes e2e lewat getByRole("status") di dalam grup ini. */}
        <output aria-live="polite" className="sr-only">{nilai}</output>
      </div>
      {name && <input type="hidden" name={name} value={nilai} disabled={disabled} />}
    </div>
  );
}
