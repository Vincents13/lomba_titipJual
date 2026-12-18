"use client";

import { useActionState } from "react";
import { PilihanChip } from "@/components/ui/kolom";
import { Pesan } from "@/components/ui/pesan";
import { kelasTombol } from "@/components/ui/gaya";
import { daftarPilihan, LABEL_TIPE_PENGUNJUNG, TIPE_PENGUNJUNG } from "@/lib/profil/pilihan";
import { NAMA_HARI } from "@/lib/titip/aturan";
import { simpanSyarat, type HasilAksi } from "@/server/alur/actions";

export type NilaiSyarat = {
  menerima: boolean;
  hariBuka: number[];
  tipe: string[];
  jamMulai: string;
  jamTutup: string;
};

const kelasIsian = "h-12 w-full rounded-xl border border-garis-isian bg-white px-3.5 text-base outline-none focus:ring-2 focus:ring-aksen-tua";

// Operasional toko: saklar menerima titipan, hari dan jam buka, pengunjung. Komisi dan kategori ada di
// form profil toko; lama titip dan jadwal bayar ditentukan UMKM per kemitraan.
export function FormSyarat({ awal, tombol = "Simpan" }: { awal: NilaiSyarat; tombol?: string }) {
  const [hasil, simpan, sibuk] = useActionState<HasilAksi, FormData>(simpanSyarat, {});

  return (
    <form action={simpan} className="grid gap-4">
      <label className="flex min-h-14 items-center justify-between gap-3 rounded-2xl bg-white p-4">
        <span>
          <strong className="block">Menerima titipan</strong>
          <span className="text-sm text-redup">Matikan bila rak sedang penuh. Toko tetap tampil di Jelajah.</span>
        </span>
        <input type="checkbox" name="menerima" defaultChecked={awal.menerima} className="size-6 accent-[#1e6b45]" />
      </label>

      <section className="grid gap-4 rounded-2xl bg-white p-4">
        <h2 className="text-lg font-bold">Jam dan hari buka</h2>
        <PilihanChip nama="hariBuka" label="Hari buka"
          pilihan={[1, 2, 3, 4, 5, 6, 7].map((h) => ({ nilai: String(h), label: NAMA_HARI[h] }))}
          terpilih={awal.hariBuka.map(String)} />
        <div className="grid grid-cols-2 gap-3">
          <div className="grid gap-1.5">
            <label htmlFor="jamMulai" className="text-sm font-semibold">Buka</label>
            <input id="jamMulai" name="jamMulai" type="time" defaultValue={awal.jamMulai} className={kelasIsian} />
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="jamTutup" className="text-sm font-semibold">Tutup</label>
            <input id="jamTutup" name="jamTutup" type="time" defaultValue={awal.jamTutup} className={kelasIsian} />
          </div>
        </div>
      </section>

      <section className="grid gap-4 rounded-2xl bg-white p-4">
        <h2 className="text-lg font-bold">Pengunjung toko</h2>
        <PilihanChip nama="tipePengunjung" label="Siapa yang biasa datang" pilihan={daftarPilihan(TIPE_PENGUNJUNG, LABEL_TIPE_PENGUNJUNG)} terpilih={awal.tipe} />
      </section>

      {hasil.pesan && <Pesan jenis={hasil.berhasil ? "sukses" : "galat"}>{hasil.pesan}</Pesan>}

      <button className={kelasTombol("utama", true)} disabled={sibuk}>{sibuk ? "Menyimpan…" : tombol}</button>
    </form>
  );
}
