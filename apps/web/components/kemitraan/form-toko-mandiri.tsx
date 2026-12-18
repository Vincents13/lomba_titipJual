"use client";

import { useActionState, useState } from "react";
import { IsianTokoMandiri } from "@/components/kemitraan/isian-toko-mandiri";
import { Pesan } from "@/components/ui/pesan";
import { kelasTombol } from "@/components/ui/gaya";
import type { StatusKontrak } from "@/server/kemitraan/actions";

const PILIHAN_LAMA = [3, 5, 7, 14] as const;

// Toko mandiri dicatat tanpa kesepakatan kontrak (keputusan pemilik 15 Des 2026): cukup data toko
// dan lama titip. Bayar tiap kunjungan; harga jual dan harga setor mengikuti Produk saya.
export function FormTokoMandiri({ aksi }: { aksi: (s: StatusKontrak, f: FormData) => Promise<StatusKontrak> }) {
  const [hasil, kirim, sibuk] = useActionState(aksi, {});
  const [lama, setLama] = useState<string>("7");
  const galat = hasil.galat ?? {};
  return (
    <form action={kirim} className="grid gap-5" noValidate>
      {hasil.pesan && <Pesan jenis="galat">{hasil.pesan}</Pesan>}
      <section className="rounded-2xl bg-white p-4">
        <IsianTokoMandiri galat={galat} awal={hasil.nilai as never} />
      </section>
      <fieldset className="grid gap-2 rounded-2xl bg-white p-4">
        <legend className="sr-only">Lama titip</legend>
        <p className="font-bold">Lama titip</p>
        <p className="text-sm text-redup">Barang diambil kembali setelah sekian hari, atau lebih cepat bila masa simpan produk lebih pendek.</p>
        <div className="flex flex-wrap gap-2">
          {[...PILIHAN_LAMA.map(String), ""].map((v) => (
            <label key={v || "ikut"} className="cursor-pointer">
              <input type="radio" name="lamaTitip" value={v} checked={lama === v} onChange={() => setLama(v)} className="peer sr-only" />
              <span className="inline-flex min-h-11 items-center rounded-full border border-garis-isian/60 px-4 text-sm peer-checked:border-hijau peer-checked:bg-hijau peer-checked:font-semibold peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-hijau">
                {v ? `${v} hari` : "Ikuti masa simpan"}
              </span>
            </label>
          ))}
        </div>
        {galat.lamaTitip && <p className="text-[13px] font-medium text-bahaya">{galat.lamaTitip}</p>}
        <p className="text-[13px] text-redup">Bayar tiap kunjungan. Harga jual dan harga setor mengikuti Produk saya, sama seperti di toko lain.</p>
      </fieldset>
      <button className={kelasTombol("utama", true)} disabled={sibuk}>{sibuk ? "Menyimpan…" : "Simpan toko"}</button>
    </form>
  );
}
