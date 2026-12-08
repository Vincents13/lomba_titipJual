"use client";

import { useActionState } from "react";
import { Kolom, Masukan, keteranganKolom } from "@/components/ui/kolom";
import { Pesan } from "@/components/ui/pesan";
import { TombolKirim } from "@/components/ui/tombol-kirim";
import type { KolomLupaSandi, StatusForm } from "@/lib/auth/skema";
import { mintaAturUlangSandi } from "@/server/auth/actions";

export function FormLupaSandi() {
  const [status, aksi] = useActionState<StatusForm<KolomLupaSandi>, FormData>(mintaAturUlangSandi, {});
  const g = status.galat ?? {};

  if (status.berhasil) {
    return (
      <Pesan jenis="sukses" className="mt-6">
        {status.pesan}
      </Pesan>
    );
  }

  return (
    <form action={aksi} className="mt-6 grid gap-4" noValidate>
      <Kolom id="email" label="Email" galat={g.email}>
        <Masukan
          {...keteranganKolom("email", g.email)}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="contoh@email.com"
          ikon="surat"
          defaultValue={status.nilai?.email}
          key={`email-${status.nilai?.email ?? ""}`}
          enterKeyHint="send"
          required
        />
      </Kolom>

      {status.pesan && <Pesan jenis="galat">{status.pesan}</Pesan>}

      <TombolKirim ikon="surat" teksProses="Mengirim…">
        Kirim tautan
      </TombolKirim>
    </form>
  );
}
