"use client";

import { gabung, kelasMasukan } from "@/components/ui/gaya";
import { Kolom, Masukan, keteranganKolom } from "@/components/ui/kolom";
import { PilihLokasi } from "@/components/ui/pilih-lokasi";

export type AwalTokoMandiri = {
  namaToko?: string;
  namaPemilik?: string;
  noWa?: string;
  alamat?: string;
  catatanToko?: string;
};

const PETUNJUK_WA = "Opsional. Untuk mengirim tautan nota lewat WhatsApp.";

// Isian data toko mandiri. Tidak dikendalikan state: form induk dikirim lewat
// startTransition sehingga isian tidak direset saat server menolak.
export function IsianTokoMandiri({
  galat,
  awal = {},
  sudahAdaLokasi = false,
}: {
  galat: Partial<Record<string, string>>;
  awal?: AwalTokoMandiri;
  sudahAdaLokasi?: boolean;
}) {
  return (
    <div className="grid gap-4">
      <Kolom id="namaToko" label="Nama toko" galat={galat.namaToko}>
        <Masukan
          {...keteranganKolom("namaToko", galat.namaToko)}
          name="namaToko"
          autoCapitalize="words"
          placeholder="Contoh: Warung Bu Tini"
          defaultValue={awal.namaToko}
          maxLength={80}
          required
        />
      </Kolom>
      <div className="grid gap-4 sm:grid-cols-2">
        <Kolom id="namaPemilik" label="Nama pemilik (opsional)" galat={galat.namaPemilik}>
          <Masukan
            {...keteranganKolom("namaPemilik", galat.namaPemilik)}
            name="namaPemilik"
            autoCapitalize="words"
            placeholder="Contoh: Bu Tini"
            defaultValue={awal.namaPemilik}
            maxLength={80}
          />
        </Kolom>
        <Kolom id="noWa" label="Nomor WhatsApp" galat={galat.noWa} petunjuk={PETUNJUK_WA}>
          <Masukan
            {...keteranganKolom("noWa", galat.noWa, PETUNJUK_WA)}
            name="noWa"
            type="tel"
            inputMode="tel"
            autoComplete="off"
            placeholder="081234567890"
            defaultValue={awal.noWa ? `0${awal.noWa.replace(/^62/, "")}` : undefined}
          />
        </Kolom>
      </div>
      <Kolom id="alamat" label="Alamat (opsional)" galat={galat.alamat}>
        <Masukan
          {...keteranganKolom("alamat", galat.alamat)}
          name="alamat"
          placeholder="Contoh: Jl. Kendangsari 3, dekat SD"
          defaultValue={awal.alamat}
          maxLength={300}
        />
      </Kolom>
      <PilihLokasi
        judul="Pin toko (opsional)"
        keterangan="Tekan Tandai saat berada di toko. Dipakai untuk status lokasi kunjungan."
        sudahAda={sudahAdaLokasi}
        galat={galat.lat}
      />
      <Kolom id="catatanToko" label="Catatan toko (opsional)" galat={galat.catatanToko}>
        <textarea
          {...keteranganKolom("catatanToko", galat.catatanToko)}
          name="catatanToko"
          rows={2}
          maxLength={1000}
          placeholder="Contoh: Buka pagi, titip ke anaknya bila Bu Tini tidak ada."
          defaultValue={awal.catatanToko}
          className={gabung(kelasMasukan, "min-h-20 py-3 leading-6")}
        />
      </Kolom>
    </div>
  );
}
