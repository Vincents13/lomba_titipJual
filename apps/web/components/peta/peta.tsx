"use client";

import dynamic from "next/dynamic";

export type Koordinat = { lat: number; lng: number };
export type PinPeta = Koordinat & { id: string; nama: string; href?: string };
export type PropsPeta = {
  pusat: Koordinat;
  pilihan?: Koordinat | null;
  onPilih?: (titik: Koordinat) => void;
  pin?: PinPeta[];
  radiusKm?: number;
};

// Leaflet membutuhkan DOM, sehingga hanya dimuat di browser.
export const Peta = dynamic<PropsPeta>(() => import("./peta-leaflet"), {
  ssr: false,
  loading: () => <div className="grid h-72 place-items-center rounded-xl bg-krem text-sm text-redup">Memuat peta…</div>,
});
