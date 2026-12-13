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
            Saya setuju foto KTP ini diperiksa admin TitipJual untuk verifikasi. Foto dihapus begitu admin
            memutuskan, dan NIK tidak dicatat.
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
