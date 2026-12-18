"use client";

import { useState } from "react";
import { rupiah } from "@/lib/format/angka";
import { kelasMasukan } from "@/components/ui/gaya";

export function SimulasiUntung() {
  const [jual, setJual] = useState("12000");
  const [setor, setSetor] = useState("9600");
  const [modal, setModal] = useState("6500");
  const [j, s, m] = [jual, setor, modal].map(Number);
  const valid = [jual, setor, modal].every((v) => v.trim() !== "") &&
    [j, s, m].every((v) => Number.isSafeInteger(v) && v >= 0) && j > 0 && s <= j;
  const kolom = [
    { id: "sim-jual", label: "Harga jual", nilai: jual, ubah: setJual },
    { id: "sim-setor", label: "Harga setor", nilai: setor, ubah: setSetor },
    { id: "sim-modal", label: "Modal", nilai: modal, ubah: setModal },
  ];
  return (
    <div className="rounded-2xl bg-krem p-4 sm:p-5">
      <div className="grid gap-3 sm:grid-cols-3">
        {kolom.map((k) => (
          <div key={k.id}>
            <label htmlFor={k.id} className="mb-1 block text-sm font-semibold">{k.label} (Rp)</label>
            <input id={k.id} className={kelasMasukan} type="number" inputMode="numeric" min={0} step={1} value={k.nilai} onChange={(e) => k.ubah(e.target.value)} />
          </div>
        ))}
      </div>
      <div className="mt-4 rounded-xl bg-white p-4" aria-live="polite">
        {valid ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm text-redup">Perkiraan untung per bungkus laku</span>
              <strong className={s < m ? "rounded bg-bahaya-latar px-3 py-2 text-bahaya" : "rounded bg-matahari px-3 py-2 text-tinta"}>{rupiah(s - m)}</strong>
            </div>
            <p className="mt-3 text-sm text-redup">Bagian toko: {rupiah(j - s)} ({((j - s) / j * 100).toLocaleString("id-ID", { maximumFractionDigits: 1 })}%)</p>
          </>
        ) : <p className="text-sm text-bahaya">Isi nominal rupiah bulat dan tidak negatif. Harga jual harus lebih dari nol, dan harga setor tidak boleh melebihi harga jual.</p>}
      </div>
      <p className="mt-3 text-xs leading-5 text-redup">Untung UMKM = harga setor − modal. Bagian toko = harga jual − harga setor. Belum termasuk biaya lain seperti kemasan dan transport.</p>
    </div>
  );
}
