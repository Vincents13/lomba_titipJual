"use client";

import Link from "next/link";
import { useState } from "react";
import { gabung, kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { LencanaStatus } from "@/components/ui/lencana-status";
import { Pesan } from "@/components/ui/pesan";
import { tanggalJam, tanggalPendek } from "@/lib/format/tanggal";
import { keTanggalWib, tambahHari, type StatusNota, type StatusTampilNota } from "@/lib/nota";
import { konfirmasiNota, sanggahNota, tandaiSudahBayar } from "@/server/nota/actions";
import type { ProdukSanggah, TandaBayar } from "@/server/nota/queries";
import { FormBayar } from "./form-bayar";
import { Lembar } from "./lembar";
import { PanelKonfirmasi } from "./panel-konfirmasi";

const LABEL_METODE = { tunai: "Tunai", transfer: "Transfer" } as const;

type Props = {
  notaId: string;
  nomor: string;
  total: number;
  versi: number;
  status: StatusNota;
  statusTampil: StatusTampilNota;
  jatuhTempo: string | null;
  tandaBayar: TandaBayar | null;
  lunasOtomatisHari: number;
  lunasPada: string | null;
  alasanBelumDiterima: string | null;
  // Halaman kemitraan (pengajuan) toko, tempat chat dengan UMKM.
  tautanChat: string;
  produkSanggah: ProdukSanggah[];
};

// Panel aksi toko pada detail nota, berbeda per status. Aturan tetap dijaga database.
export function AksiNotaToko({
  notaId,
  nomor,
  total,
  versi,
  status,
  statusTampil,
  jatuhTempo,
  tandaBayar,
  lunasOtomatisHari,
  lunasPada,
  alasanBelumDiterima,
  tautanChat,
  produkSanggah,
}: Props) {
  const [lembarBayar, setLembarBayar] = useState(false);

  if (status === "menunggu_konfirmasi") {
    return (
      <PanelKonfirmasi
        aksiKonfirmasi={konfirmasiNota}
        aksiSanggah={sanggahNota}
        isian={{ notaId, versi: String(versi) }}
        produk={produkSanggah.map((p) => ({
          kunci: p.produkId,
          nama: p.nama,
          satuan: p.satuan,
          dititip: p.dititip,
          sisaUmkm: p.sisaUmkm,
        }))}
      />
    );
  }

  if (status === "disanggah") {
    return <Pesan jenis="info">Kamu melaporkan selisih. Menunggu UMKM merevisi hitungan.</Pesan>;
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

  if (status === "dibayar_menurut_toko") {
    const tanggalOtomatis = tandaBayar
      ? tanggalPendek(tambahHari(keTanggalWib(tandaBayar.ditandaiPada), lunasOtomatisHari))
      : null;
    return (
      <div className="grid gap-3">
        <Pesan jenis="info">
          Menunggu UMKM mengecek pembayaran.
          {tanggalOtomatis && ` Lunas otomatis ${tanggalOtomatis} bila tidak ditanggapi.`}
        </Pesan>
        {tandaBayar && (
          <div className="grid gap-1.5 rounded-2xl bg-krem p-4 text-sm">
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
      </div>
    );
  }

  // belum_dibayar (termasuk yang tampil terlambat) dan bermasalah: toko bisa menandai bayar.
  return (
    <div className="grid gap-3">
      {status === "bermasalah" && (
        <Pesan jenis="galat">
          UMKM belum menerima pembayaran{alasanBelumDiterima ? `: ${alasanBelumDiterima.replace(/[.\s]+$/, "")}` : ""}.{" "}
          <Link href={tautanChat} className="font-bold underline">
            Selesaikan lewat chat.
          </Link>
        </Pesan>
      )}
      {status === "belum_dibayar" && jatuhTempo && (
        <p className={gabung("text-sm font-semibold", statusTampil === "terlambat" ? "text-bahaya" : "text-tinta")}>
          Jatuh tempo {tanggalPendek(jatuhTempo)}
        </p>
      )}
      <button type="button" onClick={() => setLembarBayar(true)} className={kelasTombol("utama", true)}>
        <Ikon nama="centang" />
        Tandai sudah dibayar
      </button>

      <Lembar terbuka={lembarBayar} onTutup={() => setLembarBayar(false)} judul={`Bayar nota ${nomor}`}>
        <FormBayar
          aksi={tandaiSudahBayar}
          isian={{ notaId }}
          nomor={nomor}
          total={total}
          statusTampil={statusTampil}
          alasanBelumDiterima={alasanBelumDiterima}
          denganKepalaKecil={false}
        />
      </Lembar>
    </div>
  );
}
