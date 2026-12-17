"use client";

import { startTransition, useActionState, useId, useState, type FormEvent } from "react";
import { Kolom, Masukan, PilihanChip, keteranganKolom } from "@/components/ui/kolom";
import { kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { PilihFoto } from "@/components/ui/pilih-foto";
import { Pesan } from "@/components/ui/pesan";
import { rupiah } from "@/lib/format/angka";
import type { StatusTampilNota } from "@/lib/nota";
import type { StatusBayar } from "@/server/nota/actions";
import { LencanaNota } from "./lencana-nota";

type Props = {
  aksi: (sebelumnya: StatusBayar, formData: FormData) => Promise<StatusBayar>;
  // Isian tersembunyi, misalnya { notaId } untuk toko berakun atau { token } untuk halaman tautan.
  isian: Record<string, string>;
  nomor: string;
  total: number;
  statusTampil: StatusTampilNota;
  // Diisi untuk nota bermasalah: alasan "Belum diterima" terakhir dari UMKM.
  alasanBelumDiterima: string | null;
  // false di dalam Lembar, yang sudah berjudul "Bayar nota <nomor>".
  denganKepalaKecil?: boolean;
  // true bila halaman sudah menampilkan total dan status sendiri (detail tagihan).
  tanpaTotal?: boolean;
  // false di halaman tautan: tandai bayar tanpa login tidak memakai bukti (keputusan 12 Des).
  denganBukti?: boolean;
};

// Form tandai sudah dibayar (frame 04). Dipakai di Kartu halaman Setoran, di Lembar detail
// nota toko, dan di halaman tautan toko mandiri (tanpa bukti). Dikirim lewat onSubmit +
// startTransition (bukan <form action>) supaya form tidak direset React saat server menolak:
// metode, foto, dan catatan tetap terisi.
export function FormBayar({
  aksi,
  isian,
  nomor,
  total,
  statusTampil,
  alasanBelumDiterima,
  denganKepalaKecil = true,
  tanpaTotal = false,
  denganBukti = true,
}: Props) {
  const [status, kirimAksi, sedangKirim] = useActionState<StatusBayar, FormData>(aksi, {});
  const [metode, setMetode] = useState<"transfer" | "tunai">("transfer");
  const idCatatan = useId();

  function kirim(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sedangKirim) return;
    const data = new FormData(e.currentTarget);
    startTransition(() => kirimAksi(data));
  }

  return (
    <form onSubmit={kirim} noValidate className="grid gap-4">
      {Object.entries(isian).map(([nama, nilai]) => (
        <input key={nama} type="hidden" name={nama} value={nilai} />
      ))}
      {!tanpaTotal && <div className="grid gap-1">
        {denganKepalaKecil && <p className="text-[13px] font-bold text-aksen-tua">Bayar nota {nomor}</p>}
        <p className="text-[32px] leading-10 font-extrabold tabular-nums">{rupiah(total)}</p>
        <div>
          <LencanaNota status={statusTampil} peran="toko" />
        </div>
      </div>}

      {statusTampil === "bermasalah" && (
        <Pesan jenis="galat">
          UMKM belum menerima pembayaran sebelumnya
          {alasanBelumDiterima ? `: ${alasanBelumDiterima.replace(/[.\s]+$/, "")}` : ""}. Tandai lagi setelah kamu
          memastikan uang terkirim.
        </Pesan>
      )}

      {/* PilihanChip tidak terkontrol; perubahan radio dibaca dari event change yang naik. */}
      <div
        onChange={(e) => {
          const t = e.target;
          if (t instanceof HTMLInputElement && t.name === "metode" && (t.value === "transfer" || t.value === "tunai")) {
            setMetode(t.value);
          }
        }}
      >
        <PilihanChip
          nama="metode"
          jenis="radio"
          label="Metode pembayaran"
          terpilih={["transfer"]}
          pilihan={[
            { nilai: "transfer", label: "Transfer" },
            { nilai: "tunai", label: "Tunai" },
          ]}
        />
      </div>

      {/* Tunai: input file dilepas dari form sehingga tidak ikut terkirim. */}
      {denganBukti && metode === "transfer" && (
        <PilihFoto nama="bukti" judul="Unggah bukti transfer" keterangan="Opsional · JPG atau PNG" galat={status.galatBukti} />
      )}

      <Kolom id={idCatatan} label="Catatan (opsional)">
        <Masukan {...keteranganKolom(idCatatan)} name="catatan" maxLength={500} />
      </Kolom>

      {status.pesan && <Pesan jenis="galat">{status.pesan}</Pesan>}

      <button type="submit" disabled={sedangKirim} aria-busy={sedangKirim} className={kelasTombol("utama", true)}>
        {sedangKirim ? (
          <>
            <Ikon nama="putar" className="animate-spin" />
            Menyimpan…
          </>
        ) : (
          <>
            <Ikon nama="centang" />
            Tandai sudah dibayar
          </>
        )}
      </button>
    </form>
  );
}
