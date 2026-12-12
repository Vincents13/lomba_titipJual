"use client";

import { useActionState } from "react";
import { Pesan } from "@/components/ui/pesan";
import { TombolKirim } from "@/components/ui/tombol-kirim";
import type { StatusAksiNota } from "@/server/nota/actions";
import { klaimTokoMandiri } from "@/server/tautan/actions";

// Tombol Klaim profil untuk akun toko yang sudah mengisi profil. Galat database di atas tombol.
export function FormKlaim({ token }: { token: string }) {
  const [status, kirim] = useActionState<StatusAksiNota, FormData>(klaimTokoMandiri, {});
  return (
    <form action={kirim} className="grid gap-3">
      <input type="hidden" name="token" value={token} />
      {status.pesan && <Pesan jenis="galat">{status.pesan}</Pesan>}
      <TombolKirim ikon="centang" teksProses="Mengklaim…">
        Klaim profil
      </TombolKirim>
    </form>
  );
}
