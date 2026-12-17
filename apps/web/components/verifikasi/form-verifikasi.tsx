"use client";

import { useActionState } from "react";
import { PilihFoto } from "@/components/ui/pilih-foto";
import { Pesan } from "@/components/ui/pesan";
import { TombolKirim } from "@/components/ui/tombol-kirim";
import { ajukanVerifikasi, type HasilVerifikasi } from "@/server/verifikasi/actions";

export function FormVerifikasi() {
  const [hasil, aksi] = useActionState<HasilVerifikasi, FormData>(ajukanVerifikasi, {});

  if (hasil.berhasil) {
    return (
      <Pesan jenis="sukses">
        Permintaan terkirim. Admin akan memeriksa nomor WA, alamat, dan KTP-mu. Kamu mendapat notifikasi saat
        sudah diputuskan.
      </Pesan>
    );
  }

  return (
    <form action={aksi} className="grid grid-cols-1 gap-4" noValidate>
      {hasil.pesan && <Pesan jenis="galat">{hasil.pesan}</Pesan>}
      <div className="grid gap-1.5">
        <label htmlFor="nik" className="text-sm font-semibold">NIK</label>
        <input id="nik" name="nik" inputMode="numeric" autoComplete="off" maxLength={16} defaultValue={hasil.nilai?.nik}
          placeholder="16 angka di KTP" aria-invalid={hasil.galatNik ? true : undefined} aria-describedby="nik-ket"
          className="h-12 rounded-xl border border-garis-isian bg-white px-3.5 text-base tracking-wider tabular-nums outline-none focus:ring-2 focus:ring-aksen-tua" />
        {hasil.galatNik
          ? <p id="nik-ket" className="text-[13px] font-medium text-bahaya">{hasil.galatNik}</p>
          : <p id="nik-ket" className="text-[13px] text-redup">Setelah admin memutuskan, hanya 4 angka terakhir yang disimpan.</p>}
      </div>
      <div className="grid gap-1.5">
        <label htmlFor="namaKtp" className="text-sm font-semibold">Nama sesuai KTP</label>
        <input id="namaKtp" name="namaKtp" autoComplete="name" maxLength={100} defaultValue={hasil.nilai?.namaKtp}
          aria-invalid={hasil.galatNama ? true : undefined}
          className="h-12 rounded-xl border border-garis-isian bg-white px-3.5 text-base outline-none focus:ring-2 focus:ring-aksen-tua" />
        {hasil.galatNama && <p className="text-[13px] font-medium text-bahaya">{hasil.galatNama}</p>}
      </div>
      <PilihFoto
        nama="ktp"
        judul="Foto KTP"
        keterangan="Pastikan nama dan foto terbaca jelas, tanpa pantulan cahaya."
        galat={hasil.galatKtp}
      />
      <div className="grid gap-1.5">
        <label className="flex min-h-11 items-start gap-3 text-sm leading-5">
          <input
            type="checkbox"
            name="setuju"
            value="1"
            className="mt-0.5 size-5 shrink-0 accent-aksen"
            aria-invalid={hasil.galatSetuju ? true : undefined}
          />
          <span>
            Saya setuju foto dan data KTP ini diperiksa admin TitipJual untuk verifikasi. Foto dihapus begitu
            admin memutuskan, dan NIK disamarkan sehingga hanya 4 angka terakhir yang tersisa.
          </span>
        </label>
        {hasil.galatSetuju && <p className="text-[13px] font-medium text-bahaya">{hasil.galatSetuju}</p>}
      </div>
      <TombolKirim ikon="unggah" teksProses="Mengunggah…">
        Ajukan verifikasi
      </TombolKirim>
    </form>
  );
}
