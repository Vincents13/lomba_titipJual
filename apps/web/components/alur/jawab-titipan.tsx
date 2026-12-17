"use client";

import { useActionState, useState } from "react";
import { Pesan } from "@/components/ui/pesan";
import { kelasTombol } from "@/components/ui/gaya";
import { terimaTitipan, tolakTitipan, type HasilAksi } from "@/server/alur/actions";

// Terima/Tolak hanya untuk titipan PERTAMA dari UMKM (SERAH-TERIMA aturan 3).
export function JawabTitipan({ kemitraanId }: { kemitraanId: string }) {
  const [hasilTerima, terima, sibukTerima] = useActionState<HasilAksi, FormData>(terimaTitipan, {});
  const [hasilTolak, tolak, sibukTolak] = useActionState<HasilAksi, FormData>(tolakTitipan, {});
  const [bukaTolak, setBukaTolak] = useState(false);
  const selesai = hasilTerima.berhasil ? hasilTerima : hasilTolak.berhasil ? hasilTolak : null;
  if (selesai) return <Pesan jenis="sukses">{selesai.pesan}</Pesan>;
  const galat = hasilTerima.pesan ?? hasilTolak.pesan;

  return (
    <div className="grid gap-2">
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className={kelasTombol("garis", true)} onClick={() => setBukaTolak((b) => !b)} aria-expanded={bukaTolak}>Tolak</button>
        <form action={terima}>
          <input type="hidden" name="kemitraanId" value={kemitraanId} />
          <button className={kelasTombol("utama", true)} disabled={sibukTerima}>Terima</button>
        </form>
      </div>
      {bukaTolak && (
        <form action={tolak} className="grid gap-2 rounded-2xl bg-krem p-3">
          <input type="hidden" name="kemitraanId" value={kemitraanId} />
          <label htmlFor={`alasan-${kemitraanId}`} className="text-sm font-semibold">Alasan menolak (opsional)</label>
          <input id={`alasan-${kemitraanId}`} name="alasan" maxLength={500} placeholder="Misalnya: rak sedang penuh"
            className="h-12 rounded-xl border border-garis-isian bg-white px-3" />
          <button className={kelasTombol("bahaya", true)} disabled={sibukTolak}>Tolak titipan</button>
          <p className="text-[13px] text-redup">UMKM akan membawa pulang barangnya.</p>
        </form>
      )}
      {galat && <Pesan jenis="galat">{galat}</Pesan>}
    </div>
  );
}
