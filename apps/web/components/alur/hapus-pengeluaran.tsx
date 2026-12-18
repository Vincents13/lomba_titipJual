"use client";

import { useRef } from "react";
import { kelasTombol } from "@/components/ui/gaya";
import { TombolKirim } from "@/components/ui/tombol-kirim";
import { hapusPengeluaran } from "@/server/alur/actions";

// Hapus pengeluaran lewat pop-up konfirmasi (<dialog> bawaan: fokus terkunci, Esc dan klik di luar
// menutup), supaya catatan tidak terhapus karena salah tekan.
export function HapusPengeluaran({ id, peran, label }: { id: string; peran: "umkm" | "toko"; label: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const tutup = () => dialog.current?.close();
  const idJudul = `judul-hapus-${id}`;
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className="min-h-11 px-2 text-sm font-semibold text-bahaya" aria-label={`Hapus pengeluaran ${label}`}>
        Hapus
      </button>
      <dialog ref={dialog} aria-labelledby={idJudul}
        onClick={(e) => { if (e.target === e.currentTarget) tutup(); }}
        className="m-auto w-[min(92vw,400px)] rounded-2xl bg-white p-0 text-tinta backdrop:bg-tinta/50">
        <form action={hapusPengeluaran} onSubmit={() => setTimeout(tutup, 0)} className="grid gap-4 p-5">
          <input type="hidden" name="peran" value={peran} />
          <input type="hidden" name="id" value={id} />
          <div className="grid gap-1.5">
            <h2 id={idJudul} className="text-lg font-bold">Hapus pengeluaran ini?</h2>
            <p className="text-sm text-redup">{label} akan dihapus dari laporan dan laba dihitung ulang. Tindakan ini tidak bisa dibatalkan.</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={tutup} className={kelasTombol("garis", true)}>Batal</button>
            <TombolKirim varian="bahaya" teksProses="Menghapus…">Ya, hapus</TombolKirim>
          </div>
        </form>
      </dialog>
    </>
  );
}
