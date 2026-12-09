"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { gabung } from "@/components/ui/gaya";
import { Pesan } from "@/components/ui/pesan";
import { ubahSaklarTitipan } from "@/server/profil/actions";

function Tombol({ nyala }: { nyala: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      role="switch"
      aria-checked={nyala}
      aria-label="Sedang menerima titipan"
      disabled={pending}
      className={gabung(
        "relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen disabled:opacity-60",
        nyala ? "bg-aksen" : "bg-garis",
      )}
    >
      <span
        className={gabung(
          "inline-block size-6 rounded-full bg-white shadow-halus transition-transform",
          nyala ? "translate-x-7" : "translate-x-1",
        )}
      />
    </button>
  );
}

// Saklar "sedang menerima titipan". Tersimpan langsung saat ditekan.
export function SaklarTitipan({ nyala }: { nyala: boolean }) {
  const [status, aksi] = useActionState(ubahSaklarTitipan, {});
  return (
    <form action={aksi} className="grid gap-3 rounded-2xl bg-white p-4 shadow-halus lg:p-5">
      <input type="hidden" name="nyala" value={nyala ? "0" : "1"} />
      <div className="flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-base font-bold">Sedang menerima titipan</p>
          <p className="mt-0.5 text-[13px] leading-[18px] text-redup">
            {nyala
              ? "UMKM bisa menemukan dan mengajukan titip ke tokomu."
              : "UMKM tidak bisa mengajukan titip baru. Kemitraan yang berjalan tetap aktif."}
          </p>
        </div>
        <Tombol nyala={nyala} />
      </div>
      {status.pesan && <Pesan jenis="galat">{status.pesan}</Pesan>}
    </form>
  );
}
