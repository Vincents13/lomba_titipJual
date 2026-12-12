"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { Kolom, Masukan, keteranganKolom } from "@/components/ui/kolom";
import { gabung, kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { LencanaStatus } from "@/components/ui/lencana-status";
import { Pesan } from "@/components/ui/pesan";
import { Stepper } from "@/components/ui/stepper";
import { TombolKirim } from "@/components/ui/tombol-kirim";
import { tanggalJam, tanggalPendek } from "@/lib/format/tanggal";
import { keTanggalWib, tambahHari, type StatusNota, type StatusTampilNota } from "@/lib/nota";
import { konfirmasiNota, sanggahNota, type StatusAksiNota } from "@/server/nota/actions";
import type { ProdukSanggah, TandaBayar } from "@/server/nota/queries";
import { FormBayar } from "./form-bayar";
import { Lembar } from "./lembar";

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

// Galat dari database (misalnya versi lama karena UMKM baru merevisi) beserta tombol muat ulang,
// karena struk yang terlihat sudah tidak berlaku.
function GalatMuatUlang({ pesan }: { pesan: string }) {
  const router = useRouter();
  return (
    <div className="grid gap-2">
      <Pesan jenis="galat">{pesan}</Pesan>
      <button type="button" onClick={() => router.refresh()} className={kelasTombol("teks", false, "justify-self-start")}>
        <Ikon nama="putar" />
        Muat ulang
      </button>
    </div>
  );
}

// Tombol kirim lembar sanggah: seperti TombolKirim, tetapi bisa nonaktif sebelum ada perubahan.
function TombolKirimSelisih({ nonaktif }: { nonaktif: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={nonaktif || pending} aria-busy={pending} className={kelasTombol("utama", true)}>
      {pending ? (
        <>
          <Ikon nama="putar" className="animate-spin" />
          Mengirim…
        </>
      ) : (
        <>
          <Ikon nama="kirim" />
          Kirim selisih ke UMKM
        </>
      )}
    </button>
  );
}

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
  const [konfirmasi, kirimKonfirmasi] = useActionState<StatusAksiNota, FormData>(konfirmasiNota, {});
  const [sanggah, kirimSanggah] = useActionState<StatusAksiNota, FormData>(sanggahNota, {});
  const [lembar, setLembar] = useState(false);
  const [lembarBayar, setLembarBayar] = useState(false);
  const [sisa, setSisa] = useState<Record<string, number>>(() =>
    Object.fromEntries(produkSanggah.map((p) => [p.produkId, p.sisaUmkm])),
  );
  const [catatan, setCatatan] = useState("");

  if (status === "menunggu_konfirmasi") {
    const adaPerubahan = produkSanggah.some((p) => sisa[p.produkId] !== p.sisaUmkm) || catatan.trim() !== "";
    const isianNota = (
      <>
        <input type="hidden" name="notaId" value={notaId} />
        <input type="hidden" name="versi" value={versi} />
      </>
    );

    return (
      <div className="grid gap-3">
        {konfirmasi.pesan && <GalatMuatUlang pesan={konfirmasi.pesan} />}
        <form action={kirimKonfirmasi}>
          {isianNota}
          <TombolKirim ikon="centang" teksProses="Mengonfirmasi…">
            Sesuai, konfirmasi
          </TombolKirim>
        </form>
        <button type="button" onClick={() => setLembar(true)} className={kelasTombol("garis", true)}>
          Ada yang tidak sesuai
        </button>

        <Lembar terbuka={lembar} onTutup={() => setLembar(false)} kecil="Laporkan selisih" judul="Sisa di rak menurut toko">
          <form action={kirimSanggah} className="grid gap-4">
            {isianNota}
            {produkSanggah.map((p) => (
              <div key={p.produkId} className="grid gap-1.5">
                <input type="hidden" name="produk" value={p.produkId} />
                <input type="hidden" name="sisa" value={sisa[p.produkId]} />
                <Stepper
                  label={produkSanggah.length > 1 ? p.nama : "Sisa di rak"}
                  nilai={sisa[p.produkId]}
                  onChange={(nilai) => setSisa((lama) => ({ ...lama, [p.produkId]: nilai }))}
                  min={0}
                  max={p.dititip}
                />
                <p className="text-[13px] text-redup tabular-nums">
                  Versi UMKM {p.sisaUmkm} {p.satuan}
                </p>
              </div>
            ))}
            <Kolom id={`catatan-${notaId}`} label="Catatan">
              <Masukan
                {...keteranganKolom(`catatan-${notaId}`)}
                name="catatan"
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                maxLength={500}
              />
            </Kolom>
            {sanggah.pesan && <GalatMuatUlang pesan={sanggah.pesan} />}
            <TombolKirimSelisih nonaktif={!adaPerubahan} />
          </form>
        </Lembar>
      </div>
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
          notaId={notaId}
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
