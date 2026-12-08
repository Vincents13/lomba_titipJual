"use client";

import { useActionState } from "react";
import { Kolom, keteranganKolom } from "@/components/ui/kolom";
import { KolomSandi } from "@/components/ui/kolom-sandi";
import { Pesan } from "@/components/ui/pesan";
import { TombolKirim } from "@/components/ui/tombol-kirim";
import type { KolomAturSandi, StatusForm } from "@/lib/auth/skema";
import { aturSandi } from "@/server/auth/actions";

const PETUNJUK_SANDI = "Minimal 8 karakter, berisi huruf dan angka.";

export function FormAturSandi() {
  const [status, aksi] = useActionState<StatusForm<KolomAturSandi>, FormData>(aturSandi, {});
  const g = status.galat ?? {};

  return (
    <form action={aksi} className="mt-6 grid gap-4" noValidate>
      <Kolom id="kataSandi" label="Kata sandi baru" galat={g.kataSandi} petunjuk={PETUNJUK_SANDI}>
        <KolomSandi
          {...keteranganKolom("kataSandi", g.kataSandi, PETUNJUK_SANDI)}
          name="kataSandi"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          required
        />
      </Kolom>

      <Kolom id="ulangiSandi" label="Ulangi kata sandi baru" galat={g.ulangiSandi}>
        <KolomSandi
          {...keteranganKolom("ulangiSandi", g.ulangiSandi)}
          name="ulangiSandi"
          autoComplete="new-password"
          maxLength={72}
          enterKeyHint="done"
          required
        />
      </Kolom>

      {status.pesan && <Pesan jenis="galat">{status.pesan}</Pesan>}

      <TombolKirim ikon="gembok" teksProses="Menyimpan…">
        Simpan kata sandi
      </TombolKirim>
    </form>
  );
}
