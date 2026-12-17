"use client";

import { useEffect, useRef } from "react";

export type Lokasi = { lat: number; lng: number; akurasi: number };

// Lokasi diambil saat tombol simpan ditekan. GPS gagal atau ditolak tidak menghalangi:
// kunjungan tetap tersimpan dengan status "Lokasi tidak tersedia".
export function ambilLokasi(batasMs = 8000): Promise<Lokasi | null> {
  return new Promise((selesai) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      selesai(null);
      return;
    }
    const cadangan = setTimeout(() => selesai(null), batasMs + 500);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        clearTimeout(cadangan);
        selesai({ lat: p.coords.latitude, lng: p.coords.longitude, akurasi: p.coords.accuracy });
      },
      () => {
        clearTimeout(cadangan);
        selesai(null);
      },
      { enableHighAccuracy: true, timeout: batasMs, maximumAge: 60000 },
    );
  });
}

// Kode permintaan (idempoten) dibuat di peramban. Kode baru dibuat saat isian berubah dan
// setelah kiriman berhasil, sehingga kirim ulang dari isian yang sama tidak membuat data ganda.
export function useIdPermintaan(ketergantungan: unknown[]) {
  const id = useRef<string | null>(null);
  useEffect(() => {
    id.current = crypto.randomUUID();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, ketergantungan);
  return {
    ambil() {
      id.current ??= crypto.randomUUID();
      return id.current;
    },
    baru() {
      id.current = crypto.randomUUID();
    },
  };
}

export async function lengkapiLokasi(data: FormData) {
  const lokasi = await ambilLokasi();
  if (lokasi) {
    data.set("lat", String(lokasi.lat));
    data.set("lng", String(lokasi.lng));
    data.set("akurasi", String(lokasi.akurasi));
  }
}
