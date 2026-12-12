"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Ikon } from "@/components/ui/ikon";

// Lembar aksi nota memakai <dialog> asli. showModal() membuat isi halaman lain tidak bisa
// difokus (fokus terkunci di lembar), Esc menutup, dan fokus kembali ke tombol pembuka.
// HP: panel dari bawah selebar layar. Laptop: dialog di tengah, lebar 480px.
export function Lembar({
  terbuka,
  onTutup,
  kecil,
  judul,
  children,
}: {
  terbuka: boolean;
  onTutup: () => void;
  // Label kecil di atas judul, opsional.
  kecil?: string;
  judul: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const idJudul = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (terbuka && !d.open) d.showModal();
    if (!terbuka && d.open) d.close();
  }, [terbuka]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={idJudul}
      onClose={onTutup}
      onClick={(e) => {
        // Klik pada latar (di luar isi) menutup lembar.
        if (e.target === e.currentTarget) onTutup();
      }}
      className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-3xl bg-white p-0 text-tinta shadow-angkat backdrop:bg-tinta/40 lg:inset-0 lg:m-auto lg:h-fit lg:w-[480px] lg:max-w-[calc(100%-2rem)] lg:rounded-3xl"
    >
      <div className="grid gap-4 px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] lg:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            {kecil && <p className="text-[13px] font-bold text-aksen-tua">{kecil}</p>}
            <h2 id={idJudul} className="text-lg font-bold">
              {judul}
            </h2>
          </div>
          <button
            type="button"
            onClick={onTutup}
            aria-label="Tutup"
            className="grid size-11 place-items-center rounded-xl text-redup hover:bg-krem hover:text-tinta focus-visible:outline-2 focus-visible:outline-aksen"
          >
            <Ikon nama="silang" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
