"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { IsianTokoMandiri, type AwalTokoMandiri } from "@/components/kemitraan/isian-toko-mandiri";
import { kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { Pesan } from "@/components/ui/pesan";
import { ubahDataTokoMandiri, type StatusKontrak } from "@/server/kemitraan/actions";

export function FormDataToko({
  kemitraanId,
  tokoMandiriId,
  awal,
  sudahAdaLokasi,
}: {
  kemitraanId: string;
  tokoMandiriId: string;
  awal: AwalTokoMandiri;
  sudahAdaLokasi: boolean;
}) {
  const [status, aksi, sedangKirim] = useActionState<StatusKontrak, FormData>(ubahDataTokoMandiri, {});

  // Dikirim lewat startTransition agar isian tidak direset saat server menolak.
  function kirim(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => aksi(data));
  }

  return (
    <form onSubmit={kirim} noValidate className="grid gap-4">
      <input type="hidden" name="kemitraanId" value={kemitraanId} />
      <input type="hidden" name="tokoMandiriId" value={tokoMandiriId} />
      <section className="rounded-2xl bg-white p-4 shadow-halus lg:p-5">
        <IsianTokoMandiri galat={status.galat ?? {}} awal={awal} sudahAdaLokasi={sudahAdaLokasi} />
      </section>
      <div className="sticky di-atas-nav z-20 -mx-4 grid gap-2 border-t border-garis bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:static lg:mx-0 lg:flex lg:items-center lg:justify-end lg:gap-4 lg:rounded-2xl lg:border-0 lg:p-4 lg:shadow-halus">
        {status.pesan && (
          <Pesan jenis="galat" className="lg:flex-1">
            {status.pesan}
          </Pesan>
        )}
        <button type="submit" disabled={sedangKirim} className={kelasTombol("utama", true, "lg:w-auto lg:min-w-52")}>
          {sedangKirim ? <Ikon nama="putar" className="animate-spin" /> : <Ikon nama="centang" />}
          {sedangKirim ? "Menyimpan…" : "Simpan data toko"}
        </button>
      </div>
    </form>
  );
}
