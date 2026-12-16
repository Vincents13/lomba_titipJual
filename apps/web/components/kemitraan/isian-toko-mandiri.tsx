"use client";

import { useRef, useState } from "react";
import { gabung, kelasMasukan } from "@/components/ui/gaya";
import { Kolom, Masukan, keteranganKolom } from "@/components/ui/kolom";
import { PilihLokasi } from "@/components/ui/pilih-lokasi";
import { cariWilayah } from "@/lib/profil/wilayah";

export type AwalTokoMandiri = {
  namaToko?: string;
  namaPemilik?: string;
  noWa?: string;
  alamat?: string;
  catatanToko?: string;
};

const PETUNJUK_WA = "Opsional. Untuk mengirim tautan nota lewat WhatsApp.";

// Isian data toko mandiri, urutannya mengikuti form daftar toko: identitas dulu, lalu lokasi.
// Peta langsung mencari GPS (kecuali pin sudah tersimpan) dan alamat terisi otomatis dari pin.
// Form induk dikirim lewat startTransition sehingga isian tidak direset saat server menolak.
export function IsianTokoMandiri({
  galat,
  awal = {},
  sudahAdaLokasi = false,
}: {
  galat: Partial<Record<string, string>>;
  awal?: AwalTokoMandiri;
  sudahAdaLokasi?: boolean;
}) {
  const [alamat, setAlamat] = useState(awal.alamat ?? "");
  const [cari, setCari] = useState<"diam" | "cari" | "gagal" | "ok">("diam");
  const batal = useRef<AbortController | null>(null);

  async function isiAlamat(t: { lat: number; lng: number }) {
    batal.current?.abort();
    const c = new AbortController();
    batal.current = c;
    setCari("cari");
    const w = await cariWilayah(t.lat, t.lng, c.signal);
    if (c.signal.aborted) return;
    const teks = w ? [w.jalan, w.kelurahan, w.kota].filter(Boolean).join(", ") : "";
    if (!teks) return setCari("gagal");
    setAlamat(teks.slice(0, 300));
    setCari("ok");
  }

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
      <PilihLokasi
        judul="Lokasi toko (opsional)"
        keterangan="Pin dipakai untuk status lokasi kunjungan. Bila kamu tidak sedang di toko, geser pin ke letak toko."
        sudahAda={sudahAdaLokasi}
        galat={galat.lat}
        onPilih={isiAlamat}
      />
      {cari !== "diam" && (
        <p role="status" className="-mt-2 text-[13px] text-redup">
          {cari === "cari" ? "Mencari alamat dari pin…" : cari === "ok" ? "Alamat terisi dari peta (data © OpenStreetMap). Periksa lagi bila kurang tepat." : "Alamat belum ditemukan. Isi manual."}
        </p>
      )}
      <Kolom id="alamat" label="Alamat (opsional)" galat={galat.alamat}>
        <Masukan
          {...keteranganKolom("alamat", galat.alamat)}
          name="alamat"
          autoComplete="street-address"
          placeholder="Contoh: Jl. Kendangsari 3, dekat SD"
          value={alamat}
          onChange={(e) => setAlamat(e.currentTarget.value)}
          maxLength={300}
        />
      </Kolom>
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
