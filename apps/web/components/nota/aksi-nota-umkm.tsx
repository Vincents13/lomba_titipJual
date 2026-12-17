"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { PilihanChip, Kolom, keteranganKolom } from "@/components/ui/kolom";
import { gabung, kelasMasukan, kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { LencanaStatus } from "@/components/ui/lencana-status";
import { Pesan } from "@/components/ui/pesan";
import { TombolKirim } from "@/components/ui/tombol-kirim";
import { tanggalJam } from "@/lib/format/tanggal";
import type { StatusNota } from "@/lib/nota";
import { belumDiterima, uangSudahDiterima, type StatusAksiNota } from "@/server/nota/actions";
import type { TandaBayar } from "@/server/nota/queries";
import { Lembar } from "./lembar";

const LABEL_METODE = { tunai: "Tunai", transfer: "Transfer" } as const;

type Props = {
  notaId: string;
  status: StatusNota;
  alasanSanggah: string | null;
  tandaBayar: TandaBayar | null;
  lunasPada: string | null;
  lunasOtomatisHari: number;
  // Halaman kemitraan untuk chat (hanya toko terdaftar).
  tautanChat: string | null;
};

// Panel aksi UMKM pada detail nota, berbeda per status. Aturan tetap dijaga database.
export function AksiNotaUmkm({
  notaId,
  status,
  alasanSanggah,
  tandaBayar,
  lunasPada,
  lunasOtomatisHari,
  tautanChat,
}: Props) {
  const [terima, kirimTerima] = useActionState<StatusAksiNota, FormData>(uangSudahDiterima, {});
  const [tolak, kirimTolak] = useActionState<StatusAksiNota, FormData>(belumDiterima, {});
  const [lembar, setLembar] = useState<"terima" | "tolak" | null>(null);

  // Tutup lembar setelah berhasil; halaman disegarkan lewat revalidatePath.
  useEffect(() => {
    if (terima.berhasil || tolak.berhasil) setLembar(null);
  }, [terima, tolak]);

  const hrefRevisi = `/umkm/nota/${notaId}/revisi`;

  if (status === "menunggu_konfirmasi") {
    return (
      <div className="grid gap-3">
        <Pesan jenis="info">Menunggu konfirmasi toko.</Pesan>
        <Link href={hrefRevisi} className={kelasTombol("garis", true)}>
          <Ikon nama="pensil" />
          Ubah hitungan
        </Link>
      </div>
    );
  }

  if (status === "disanggah") {
    return (
      <div className="grid gap-3">
        <Pesan jenis="galat">Toko menyanggah hitungan{alasanSanggah ? `: ${alasanSanggah}` : "."}</Pesan>
        <Link href={hrefRevisi} className={kelasTombol("utama", true)}>
          <Ikon nama="pensil" />
          Revisi kunjungan
        </Link>
      </div>
    );
  }

  if (status === "lunas") {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <LencanaStatus jenis="sukses" ikon="centang">
          Lunas
        </LencanaStatus>
        {lunasPada && <span className="text-sm text-redup">{tanggalJam(lunasPada)}</span>}
      </div>
    );
  }

  const isianNota = <input type="hidden" name="notaId" value={notaId} />;

  if (status === "dibayar_menurut_toko") {
    return (
      <div className="grid gap-3">
        {tandaBayar && (
          <div className="grid gap-1.5 rounded-2xl bg-krem p-4 text-sm">
            <p className="font-bold">Toko sudah menandai bayar</p>
            <p>
              {LABEL_METODE[tandaBayar.metode]} · {tanggalJam(tandaBayar.ditandaiPada)}
            </p>
            {tandaBayar.catatan && <p className="break-words text-redup">{tandaBayar.catatan}</p>}
            {tandaBayar.buktiUrl && (
              <a
                href={tandaBayar.buktiUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 w-fit items-center gap-1.5 font-semibold text-aksen-tua hover:underline"
              >
                <Ikon nama="dokumen" ukuran={18} />
                Lihat bukti
              </a>
            )}
          </div>
        )}
        {terima.pesan && <Pesan jenis="galat">{terima.pesan}</Pesan>}
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setLembar("tolak")} className={kelasTombol("garis", true)}>
            Belum diterima
          </button>
          <form action={kirimTerima}>
            {isianNota}
            <TombolKirim teksProses="Menyimpan…">Uang sudah diterima</TombolKirim>
          </form>
        </div>
        <p className="text-[13px] leading-[18px] text-redup">
          Bila tidak ditanggapi, nota lunas otomatis {lunasOtomatisHari} hari setelah toko menandai bayar.
        </p>

        <Lembar terbuka={lembar === "tolak"} onTutup={() => setLembar(null)} judul="Belum diterima">
          <form action={kirimTolak} className="grid gap-4">
            {isianNota}
            <Kolom id={`alasan-${notaId}`} label="Alasan (opsional)">
              <textarea
                {...keteranganKolom(`alasan-${notaId}`)}
                name="alasan"
                maxLength={500}
                rows={3}
                className={gabung(kelasMasukan, "min-h-24 py-3")}
              />
            </Kolom>
            {tolak.pesan && <Pesan jenis="galat">{tolak.pesan}</Pesan>}
            <TombolKirim teksProses="Mengirim…">Kirim</TombolKirim>
          </form>
        </Lembar>
      </div>
    );
  }

  // belum_dibayar (termasuk yang tampil terlambat) dan bermasalah: UMKM menerima langsung.
  // Aksi ini berlaku untuk seluruh tagihan (semua kunjungan dengan jatuh tempo yang sama).
  return (
    <div className="grid gap-3">
      {status === "bermasalah" && (
        <Pesan jenis="info">
          <Link href={`/umkm/tagihan/${notaId}`} className="underline">
            Buka tagihan untuk menghubungi toko lewat WhatsApp.
          </Link>
        </Pesan>
      )}
      <button type="button" onClick={() => setLembar("terima")} className={kelasTombol("utama", true)}>
        <Ikon nama="centang" />
        Uang sudah diterima
      </button>

      <Lembar terbuka={lembar === "terima"} onTutup={() => setLembar(null)} judul="Uang sudah diterima">
        <form action={kirimTerima} className="grid gap-4">
          {isianNota}
          <PilihanChip
            nama="metode"
            jenis="radio"
            label="Cara bayar"
            pilihan={[
              { nilai: "tunai", label: "Tunai" },
              { nilai: "transfer", label: "Transfer" },
            ]}
          />
          {terima.pesan && <Pesan jenis="galat">{terima.pesan}</Pesan>}
          <TombolKirim teksProses="Menyimpan…">Simpan</TombolKirim>
        </form>
      </Lembar>
    </div>
  );
}
