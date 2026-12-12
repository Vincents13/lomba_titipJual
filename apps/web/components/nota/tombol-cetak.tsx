"use client";

import { useEffect, useState } from "react";
import { kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { Logo } from "@/components/ui/logo";
import { tanggalJam } from "@/lib/format/tanggal";

// Cetak / simpan PDF memakai dialog cetak browser (window.print), tanpa pustaka PDF.
export function TombolCetak() {
  return (
    <button type="button" onClick={() => window.print()} className={kelasTombol("garis", true, "print:hidden")}>
      <Ikon nama="dokumen" />
      Cetak / simpan PDF
    </button>
  );
}

// Kop kecil yang hanya tampil saat dicetak, beserta aturan halaman cetak (margin 12 mm) yang
// tidak bisa ditulis sebagai kelas Tailwind. <style> dengan href/precedence diangkat React ke
// <head> dan hanya ada di halaman nota.
export function KopCetak() {
  return (
    <>
      <style href="titipjual-cetak-nota" precedence="default">
        {"@page { margin: 12mm; }"}
      </style>
      <div className="hidden print:block">
        <Logo kecil />
      </div>
    </>
  );
}

// Baris kecil di bawah hasil cetak. Waktu diambil saat dialog cetak dibuka, bukan saat halaman
// dimuat, dan hanya di browser (tidak dirender server agar tidak ada selisih hidrasi).
export function KakiCetak() {
  const [waktu, setWaktu] = useState<Date | null>(null);
  useEffect(() => {
    const perbarui = () => setWaktu(new Date());
    perbarui();
    window.addEventListener("beforeprint", perbarui);
    return () => window.removeEventListener("beforeprint", perbarui);
  }, []);
  return (
    <p className="hidden text-xs text-black print:block">
      {waktu ? `Dicetak ${tanggalJam(waktu)} WIB dari TitipJual` : "Dicetak dari TitipJual"}
    </p>
  );
}
