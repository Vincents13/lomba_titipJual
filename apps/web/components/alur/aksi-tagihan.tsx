"use client";

import { useActionState, useState } from "react";
import { Pesan } from "@/components/ui/pesan";
import { kelasTombol } from "@/components/ui/gaya";
import { rupiah } from "@/lib/format/angka";
import { terimaTagihan, tolakBayarTagihan, type HasilAksi } from "@/server/alur/actions";
import type { StatusTagihan } from "@/server/alur/queries";

// Aksi UMKM di detail tagihan: uang diterima (lunas) atau belum diterima (bermasalah).
export function AksiTagihanUmkm({ notaId, status, total, mandiri }: {
  notaId: string;
  status: StatusTagihan;
  total: number;
  mandiri: boolean;
}) {
  const [hasilTerima, terima, sibukTerima] = useActionState<HasilAksi, FormData>(terimaTagihan, {});
  const [hasilTolak, tolak, sibukTolak] = useActionState<HasilAksi, FormData>(tolakBayarTagihan, {});
  const [bukaTolak, setBukaTolak] = useState(false);
  const selesai = hasilTerima.berhasil || hasilTolak.berhasil;

  // Pesan sukses didahulukan: setelah aksi, halaman ikut segar dan status sudah "lunas".
  if (selesai) return <Pesan jenis="sukses">{hasilTerima.pesan ?? hasilTolak.pesan}</Pesan>;
  if (status === "lunas") return null;

  if (status === "dibayar_menurut_toko") {
    return (
      <div className="grid gap-3">
        <p className="text-sm text-redup">Toko menandai sudah membayar {rupiah(total)}. Cek uangnya dulu.</p>
        <form action={terima}>
          <input type="hidden" name="notaId" value={notaId} />
          <button className={kelasTombol("utama", true)} disabled={sibukTerima}>Uang sudah diterima</button>
        </form>
        {!bukaTolak ? (
          <button type="button" className={kelasTombol("garisBahaya", true)} onClick={() => setBukaTolak(true)}>Belum diterima</button>
        ) : (
          <form action={tolak} className="grid gap-2 rounded-2xl bg-bahaya-latar p-3">
            <input type="hidden" name="notaId" value={notaId} />
            <label htmlFor="alasan-tolak" className="text-sm font-semibold">Apa yang belum sesuai? (opsional)</label>
            <input id="alasan-tolak" name="alasan" maxLength={500} className="h-12 rounded-xl border border-garis-isian bg-white px-3" />
            <button className={kelasTombol("bahaya", true)} disabled={sibukTolak}>Tandai belum diterima</button>
            <p className="text-[13px] text-redup">Tagihan jadi Bermasalah. Selesaikan dengan toko lewat WhatsApp.</p>
          </form>
        )}
        {(hasilTerima.pesan || hasilTolak.pesan) && <Pesan jenis="galat">{hasilTerima.pesan ?? hasilTolak.pesan}</Pesan>}
      </div>
    );
  }

  // Belum dibayar, terlambat, atau bermasalah: uang diterima langsung (biasanya tunai saat kunjungan).
  return (
    <div className="grid gap-2">
      <form action={terima}>
        <input type="hidden" name="notaId" value={notaId} />
        <input type="hidden" name="metode" value="tunai" />
        <button className={kelasTombol(mandiri ? "utama" : "garis", true)} disabled={sibukTerima}>Uang tunai sudah diterima</button>
      </form>
      <p className="text-[13px] text-redup">Pakai ini bila toko membayar tunai langsung kepadamu. Tagihan menjadi lunas.</p>
      {hasilTerima.pesan && !hasilTerima.berhasil && <Pesan jenis="galat">{hasilTerima.pesan}</Pesan>}
    </div>
  );
}
