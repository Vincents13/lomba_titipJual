"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Kolom, Masukan, keteranganKolom } from "@/components/ui/kolom";
import { KolomSandi } from "@/components/ui/kolom-sandi";
import { Pesan } from "@/components/ui/pesan";
import { TombolKirim } from "@/components/ui/tombol-kirim";
import type { KolomMasuk, StatusForm } from "@/lib/auth/skema";
import { masuk } from "@/server/auth/actions";

export function FormMasuk({ lanjut }: { lanjut: string }) {
  const [status, aksi] = useActionState<StatusForm<KolomMasuk>, FormData>(masuk, {});
  const g = status.galat ?? {};

  return (
    <form action={aksi} className="mt-6 grid gap-4" noValidate>
      <input type="hidden" name="lanjut" value={lanjut} />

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
          required
        />
      </Kolom>

      <div className="grid gap-1">
        <Kolom id="kataSandi" label="Kata sandi" galat={g.kataSandi}>
          <KolomSandi
            {...keteranganKolom("kataSandi", g.kataSandi)}
            name="kataSandi"
            autoComplete="current-password"
            placeholder="Masukkan kata sandi"
            enterKeyHint="go"
            required
          />
        </Kolom>
        <div className="flex justify-end">
          <Link
            href="/lupa-sandi"
            className="inline-flex min-h-11 items-center px-1 text-sm font-bold text-aksen-tua hover:underline"
          >
            Lupa kata sandi?
          </Link>
        </div>
      </div>

      {status.pesan && <Pesan jenis="galat">{status.pesan}</Pesan>}

      <TombolKirim ikon="gembok" teksProses="Memeriksa…">
        Masuk
      </TombolKirim>
    </form>
  );
}
