"use client";

import { useRef } from "react";
import { Ikon } from "@/components/ui/ikon";

// Galeri foto yang digeser ke samping. Foto tampil utuh (object-contain); sisa ruang diisi versi
// buram foto yang sama supaya foto tegak maupun mendatar tidak terpotong. Di HP digeser dengan jari,
// di laptop lewat tombol panah (scrollbar disembunyikan).
export function GaleriGeser({ foto, nama }: { foto: string[]; nama: string }) {
  const daftar = useRef<HTMLUListElement>(null);
  const banyak = foto.length > 1;

  function geser(arah: 1 | -1) {
    const el = daftar.current;
    if (el) el.scrollBy({ left: arah * el.clientWidth * 0.8, behavior: "smooth" });
  }

  return (
    <div className="relative">
      <ul ref={daftar} aria-label={`Foto ${nama}`}
        className="flex snap-x snap-mandatory gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {foto.map((url, i) => (
          <li key={url} className={`relative h-64 shrink-0 snap-start overflow-hidden bg-netral-latar sm:h-80 ${banyak ? "w-[88%] sm:w-[70%]" : "w-full"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="" aria-hidden loading="lazy" className="absolute inset-0 size-full scale-110 object-cover opacity-60 blur-xl" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt={`Foto ${nama} ${i + 1} dari ${foto.length}`} loading={i === 0 ? "eager" : "lazy"} className="relative size-full object-contain" />
            {banyak && (
              <span className="absolute right-2 bottom-2 rounded-full bg-tinta/70 px-2 py-0.5 text-[12px] font-semibold text-white tabular-nums">{i + 1}/{foto.length}</span>
            )}
          </li>
        ))}
      </ul>
      {banyak && (
        <>
          <button type="button" onClick={() => geser(-1)} aria-label="Foto sebelumnya"
            className="absolute top-1/2 left-2 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow sm:grid">
            <Ikon nama="chevronKanan" ukuran={20} className="rotate-180" />
          </button>
          <button type="button" onClick={() => geser(1)} aria-label="Foto berikutnya"
            className="absolute top-1/2 right-2 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow sm:grid">
            <Ikon nama="chevronKanan" ukuran={20} />
          </button>
        </>
      )}
    </div>
  );
}
