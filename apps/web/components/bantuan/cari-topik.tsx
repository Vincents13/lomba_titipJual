"use client";

import { useState } from "react";
import { Ikon } from "@/components/ui/ikon";

// Kotak cari di Pusat bantuan. Menyaring topik di halaman (elemen [data-topik]) berdasarkan teksnya,
// membuka topik yang cocok, dan menyembunyikan kelompok yang tidak punya hasil. Tanpa JavaScript,
// semua topik tetap tampil.
export function CariTopik() {
  const [kosong, setKosong] = useState(false);

  function saring(kata: string) {
    const q = kata.trim().toLowerCase();
    let ada = 0;
    document.querySelectorAll<HTMLElement>("[data-kelompok]").forEach((kel) => {
      let adaDiKelompok = 0;
      kel.querySelectorAll<HTMLDetailsElement>("[data-topik]").forEach((t) => {
        const cocok = !q || (t.textContent ?? "").toLowerCase().includes(q);
        t.hidden = !cocok;
        if (q && cocok) t.open = true;
        if (cocok) adaDiKelompok++;
      });
      kel.hidden = adaDiKelompok === 0;
      ada += adaDiKelompok;
    });
    setKosong(q !== "" && ada === 0);
  }

  return (
    <div className="grid gap-2">
      <label className="relative block">
        <span className="sr-only">Cari bantuan</span>
        <Ikon nama="cari" ukuran={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-samar" />
        <input type="search" onChange={(e) => saring(e.currentTarget.value)} placeholder="Cari, misalnya: tagihan, komisi, lupa sandi"
          className="h-12 w-full rounded-full border border-garis-isian bg-white pr-4 pl-11 text-base outline-none focus:ring-2 focus:ring-hijau" />
      </label>
      {kosong && <p role="status" className="text-sm text-redup">Topik tidak ditemukan. Tanyakan langsung ke CS lewat tombol chat.</p>}
    </div>
  );
}
