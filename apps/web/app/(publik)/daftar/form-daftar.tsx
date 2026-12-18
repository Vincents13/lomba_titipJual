"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Kolom, Masukan, keteranganKolom } from "@/components/ui/kolom";
import { KolomSandi } from "@/components/ui/kolom-sandi";
import { Pesan } from "@/components/ui/pesan";
import { TombolKirim } from "@/components/ui/tombol-kirim";
import type { KolomDaftar, StatusForm } from "@/lib/auth/skema";
import { daftar } from "@/server/auth/actions";

const PETUNJUK_SANDI = "Minimal 8 karakter, berisi huruf dan angka.";
const PETUNJUK_WA = "Dipakai untuk mengirim nota dan pengingat.";

export function FormDaftar() {
  const [status, aksi] = useActionState<StatusForm<KolomDaftar>, FormData>(daftar, {});
  const g = status.galat ?? {};
  const n = status.nilai ?? {};

  if (status.berhasil) {
    return (
      <Pesan jenis="sukses" className="mt-6">
        {status.pesan}
      </Pesan>
    );
  }

  return (
    <form action={aksi} className="mt-6 grid gap-4" noValidate>
      {/* key: isi ulang nilai setelah galat (React mereset form setelah aksi selesai). */}
      <div key={JSON.stringify(n)} className="grid gap-4">
        <Kolom id="nama" label="Nama lengkap" galat={g.nama}>
          <Masukan
            {...keteranganKolom("nama", g.nama)}
            name="nama"
            autoComplete="name"
            autoCapitalize="words"
            placeholder="Contoh: Sri Wahyuni"
            defaultValue={n.nama}
            required
          />
        </Kolom>

        <Kolom id="noWa" label="Nomor WhatsApp" galat={g.noWa} petunjuk={PETUNJUK_WA}>
          <Masukan
            {...keteranganKolom("noWa", g.noWa, PETUNJUK_WA)}
            name="noWa"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="081234567890"
            defaultValue={n.noWa}
            required
          />
        </Kolom>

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
            defaultValue={n.email}
            required
          />
        </Kolom>
      </div>

      <Kolom id="kataSandi" label="Kata sandi" galat={g.kataSandi} petunjuk={PETUNJUK_SANDI}>
        <KolomSandi
          {...keteranganKolom("kataSandi", g.kataSandi, PETUNJUK_SANDI)}
          name="kataSandi"
          autoComplete="new-password"
          placeholder="Buat kata sandi"
          minLength={8}
          maxLength={72}
          enterKeyHint="go"
          required
        />
      </Kolom>

      {status.pesan && <Pesan jenis="galat">{status.pesan}</Pesan>}

      <p className="text-[13px] leading-5 text-redup">
        Dengan menekan Daftar, kamu menyetujui{" "}
        <Link href="/syarat" target="_blank" className="font-semibold text-hijau-tua underline">Syarat Layanan</Link> dan{" "}
        <Link href="/privasi" target="_blank" className="font-semibold text-hijau-tua underline">Kebijakan Privasi</Link> TitipJual.
      </p>

      <TombolKirim ikon="panahKanan" teksProses="Membuat akun…">
        Daftar
      </TombolKirim>
    </form>
  );
}
