"use client";

import { useState, type ChangeEvent } from "react";
import { FormKunjungan, type IsianAwal } from "@/components/alur/form-kunjungan";
import { Ikon } from "@/components/ui/ikon";
import { Pesan } from "@/components/ui/pesan";
import { kelasTombol } from "@/components/ui/gaya";
import { bacaFotoNota, type HasilBaca } from "@/server/alur/foto-nota";
import type { ProdukRak, ProdukTitip, SyaratToko } from "@/server/alur/titip";

// Foto diperkecil di peramban (sisi terpanjang 1600 px, JPEG) agar cepat terkirim dan < 5 MB.
async function perkecil(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const skala = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const kanvas = document.createElement("canvas");
  kanvas.width = Math.round(bitmap.width * skala);
  kanvas.height = Math.round(bitmap.height * skala);
  kanvas.getContext("2d")!.drawImage(bitmap, 0, 0, kanvas.width, kanvas.height);
  return new Promise((selesai, gagal) => kanvas.toBlob((b) => (b ? selesai(b) : gagal(new Error("kanvas"))), "image/jpeg", 0.85));
}

export function BacaFotoNota({
  kemitraanId, tokoMandiriId, namaToko, rak, isiUlang, syarat, hariIni,
}: {
  kemitraanId: string;
  tokoMandiriId: string;
  namaToko: string;
  rak: ProdukRak[];
  isiUlang: ProdukTitip[];
  syarat: SyaratToko;
  hariIni: string;
}) {
  const [sibuk, setSibuk] = useState(false);
  const [hasil, setHasil] = useState<HasilBaca | null>(null);
  const [pratinjau, setPratinjau] = useState<string | null>(null);

  async function pilih(e: ChangeEvent<HTMLInputElement>) {
    const file = e.currentTarget.files?.[0];
    if (!file) return;
    setSibuk(true);
    setHasil(null);
    try {
      const kecil = await perkecil(file).catch(() => file);
      setPratinjau(URL.createObjectURL(kecil));
      const data = new FormData();
      data.set("kemitraanId", kemitraanId);
      data.set("foto", new File([kecil], "nota.jpg", { type: kecil.type || "image/jpeg" }));
      setHasil(await bacaFotoNota(data));
    } catch {
      setHasil({ ok: false, pesan: "Foto belum terkirim karena sinyal terputus. Coba lagi." });
    } finally {
      setSibuk(false);
    }
  }

  if (hasil?.ok) {
    const awal: IsianAwal = Object.fromEntries(hasil.baris.map((b) => [b.produkId, { hitung: true, tetap: 0, kembali: b.kembali }]));
    const pola = Object.fromEntries(
      hasil.baris.filter((b) => b.teks && !b.ragu).map((b) => [b.teks, { produk_id: b.produkId }]),
    );
    return (
      <div className="grid gap-4">
        <div className="grid gap-3 rounded-2xl bg-white p-4 sm:grid-cols-[220px_1fr] sm:items-start">
          {pratinjau && (
            // Foto nota tampil utuh (object-contain) supaya angkanya bisa dicocokkan dengan isian di bawah.
            // Ketuk untuk membuka ukuran penuh di tab baru.
            <a href={pratinjau} target="_blank" rel="noopener" aria-label="Buka foto nota ukuran penuh"
              className="relative block h-64 overflow-hidden rounded-xl bg-netral-latar sm:h-72">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={pratinjau} alt="" aria-hidden className="absolute inset-0 size-full scale-110 object-cover opacity-60 blur-xl" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={pratinjau} alt="Foto nota yang dibaca" className="relative size-full object-contain" />
              <span className="absolute right-2 bottom-2 rounded-full bg-tinta/70 px-2 py-0.5 text-[12px] font-semibold text-white">Perbesar</span>
            </a>
          )}
          <div className="min-w-0 text-sm">
            <p className="font-semibold">Foto terbaca. Periksa angkanya sebelum menyimpan.</p>
            <p className="text-redup">Baris kuning belum pasti. Sisa kuota hari ini: {hasil.sisaKuota} foto.</p>
            {hasil.catatan && <p className="mt-1 text-redup">Catatan: {hasil.catatan}</p>}
          </div>
        </div>
        <FormKunjungan
          kemitraanId={kemitraanId}
          namaToko={namaToko}
          mandiri
          rak={rak}
          isiUlang={isiUlang}
          syarat={syarat}
          hariIni={hariIni}
          awal={awal}
          fotoNota={hasil.foto}
          tokoMandiriId={tokoMandiriId}
          pola={pola}
          ragu={hasil.baris.filter((b) => b.ragu).map((b) => b.produkId)}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto grid w-full max-w-xl gap-4">
      <label className="grid cursor-pointer place-items-center gap-3 rounded-2xl border-2 border-dashed border-garis-isian bg-white p-8 text-center focus-within:ring-2 focus-within:ring-aksen-tua">
        <span className="grid size-14 place-items-center rounded-full bg-aksen-lembut text-aksen-tua">
          {sibuk ? <Ikon nama="putar" ukuran={28} className="animate-spin" /> : <Ikon nama="kamera" ukuran={28} />}
        </span>
        <span className="font-semibold">{sibuk ? "Membaca nota…" : "Ambil foto nota"}</span>
        <span className="text-sm text-redup">Foto dari atas, seluruh nota masuk, cahaya cukup.</span>
        <input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="sr-only" onChange={pilih} disabled={sibuk} />
      </label>
      {hasil && !hasil.ok && <Pesan jenis="galat">{hasil.pesan}</Pesan>}
      <a href={`/umkm/kunjungan/${kemitraanId}`} className={kelasTombol("teks")}>Isi angka secara manual</a>
    </div>
  );
}
