"use client";

import { useActionState, useRef } from "react";
import { Pesan } from "@/components/ui/pesan";
import { kelasMasukan, kelasTombol } from "@/components/ui/gaya";
import { TombolKirim } from "@/components/ui/tombol-kirim";
import { terimaTitipan, tolakTitipan, type HasilAksi } from "@/server/alur/actions";

// Terima/Tolak hanya untuk titipan PERTAMA dari UMKM (SERAH-TERIMA aturan 3). Tolak memakai pop-up
// (<dialog> bawaan) supaya kartu di sebelahnya tidak ikut memanjang dan tidak tertekan tanpa sengaja.
// Setelah berhasil, server mengarahkan ke Beranda dengan pesan hasil.
export function JawabTitipan({ kemitraanId, namaUmkm }: { kemitraanId: string; namaUmkm: string }) {
  const [hasilTerima, terima] = useActionState<HasilAksi, FormData>(terimaTitipan, {});
  const [hasilTolak, tolak] = useActionState<HasilAksi, FormData>(tolakTitipan, {});
  const dialog = useRef<HTMLDialogElement>(null);
  const tutup = () => dialog.current?.close();
  const idJudul = `judul-tolak-titipan-${kemitraanId}`;

  return (
    <div className="grid gap-2">
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className={kelasTombol("garis", true)} onClick={() => dialog.current?.showModal()}>Tolak</button>
        <form action={terima}>
          <input type="hidden" name="kemitraanId" value={kemitraanId} />
          <TombolKirim teksProses="Menerima…">Terima</TombolKirim>
        </form>
      </div>
      {hasilTerima.pesan && <Pesan jenis="galat">{hasilTerima.pesan}</Pesan>}
      <dialog ref={dialog} aria-labelledby={idJudul}
        onClick={(e) => { if (e.target === e.currentTarget) tutup(); }}
        className="m-auto w-[min(92vw,420px)] rounded-2xl bg-white p-0 text-tinta backdrop:bg-tinta/50">
        <form action={tolak} className="grid gap-4 p-5">
          <input type="hidden" name="kemitraanId" value={kemitraanId} />
          <div className="grid gap-1.5">
            <h2 id={idJudul} className="text-lg font-bold">Tolak titipan {namaUmkm}?</h2>
            <p className="text-sm text-redup">{namaUmkm} akan diberi tahu dan membawa pulang barangnya.</p>
          </div>
          <label className="grid gap-1.5">
            <span className="text-sm font-semibold">Alasan <span className="font-normal text-redup">(opsional)</span></span>
            <input name="alasan" maxLength={500} placeholder="Misalnya: rak sedang penuh" className={kelasMasukan} />
          </label>
          {hasilTolak.pesan && <Pesan jenis="galat">{hasilTolak.pesan}</Pesan>}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={tutup} className={kelasTombol("garis", true)}>Batal</button>
            <TombolKirim varian="bahaya" teksProses="Menolak…">Ya, tolak</TombolKirim>
          </div>
        </form>
      </dialog>
    </div>
  );
}
