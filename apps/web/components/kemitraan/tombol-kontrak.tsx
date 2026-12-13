"use client";

import { useActionState, useState } from "react";
import { Ikon } from "@/components/ui/ikon";
import { gabung, kelasMasukan, kelasTombol } from "@/components/ui/gaya";
import { Pesan } from "@/components/ui/pesan";
import { TombolKirim } from "@/components/ui/tombol-kirim";
import {
  akhiriKemitraan,
  batalkanPengajuan,
  setujuiKontrak,
  tolakKontrak,
} from "@/server/kemitraan/actions";

type Id = { kemitraanId: string; kontrakId?: string };

function Tersembunyi({ kemitraanId, kontrakId }: Id) {
  return (
    <>
      <input type="hidden" name="kemitraanId" value={kemitraanId} />
      {kontrakId && <input type="hidden" name="kontrakId" value={kontrakId} />}
    </>
  );
}

// Setujui usulan terbaru. Satu tekan langsung berlaku karena isi usulan sudah terlihat di atas.
export function TombolSetujui({ kemitraanId, kontrakId, versi }: Id & { kontrakId: string; versi: number }) {
  const [status, aksi] = useActionState(setujuiKontrak, {});
  return (
    <form action={aksi} className="grid gap-2">
      <Tersembunyi kemitraanId={kemitraanId} kontrakId={kontrakId} />
      {status.pesan && <Pesan jenis="galat">{status.pesan}</Pesan>}
      <TombolKirim ikon="centang" teksProses="Menyetujui…">
        Setujui versi {versi}
      </TombolKirim>
    </form>
  );
}

// Tolak usulan. Tekan pertama membuka kolom alasan (opsional) agar tidak tertekan tanpa sengaja.
export function TombolTolak({
  kemitraanId,
  kontrakId,
  labelTombol,
  keterangan,
  buka: bukaLuar,
  setBuka: setBukaLuar,
}: Id & { kontrakId: string; labelTombol: string; keterangan?: string; buka?: boolean; setBuka?: (v: boolean) => void }) {
  const [status, aksi] = useActionState(tolakKontrak, {});
  const [bukaDalam, setBukaDalam] = useState(false);
  const buka = bukaLuar ?? bukaDalam;
  const setBuka = setBukaLuar ?? setBukaDalam;

  if (!buka) {
    return (
      <button type="button" onClick={() => setBuka(true)} className={kelasTombol("garisBahaya", true)}>
        <Ikon nama="silang" />
        {labelTombol}
      </button>
    );
  }
  return (
    <form action={aksi} className="grid gap-2 rounded-xl border border-garis bg-white p-3">
      <Tersembunyi kemitraanId={kemitraanId} kontrakId={kontrakId} />
      {keterangan && <p className="text-sm leading-5 font-medium text-bahaya">{keterangan}</p>}
      <label className="grid gap-1.5">
        <span className="text-sm font-semibold">Alasan (opsional)</span>
        <textarea
          name="alasan"
          rows={2}
          maxLength={500}
          placeholder="Misalnya: harga setor terlalu tinggi untuk toko kami."
          className={gabung(kelasMasukan, "min-h-20 py-3 leading-6")}
        />
      </label>
      {status.pesan && <Pesan jenis="galat">{status.pesan}</Pesan>}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setBuka(false)} className={kelasTombol("garis", true)}>
          Kembali
        </button>
        <TombolKirim ikon="silang" varian="bahaya" teksProses="Menolak…">
          {labelTombol}
        </TombolKirim>
      </div>
    </form>
  );
}

// Tombol dua langkah untuk aksi yang tidak bisa diulang (batalkan, akhiri).
function TombolKonfirmasi({
  aksi: aksiServer,
  kemitraanId,
  label,
  pertanyaan,
  labelYakin,
}: {
  aksi: typeof batalkanPengajuan;
  kemitraanId: string;
  label: string;
  pertanyaan: string;
  labelYakin: string;
}) {
  const [status, aksi] = useActionState(aksiServer, {});
  const [yakin, setYakin] = useState(false);

  if (!yakin) {
    return (
      <div className="grid gap-2">
        {status.pesan && <Pesan jenis="galat">{status.pesan}</Pesan>}
        <button
          type="button"
          onClick={() => setYakin(true)}
          className={kelasTombol("teks", true, "text-bahaya hover:text-bahaya")}
        >
          {label}
        </button>
      </div>
    );
  }
  return (
    <form action={aksi} className="grid gap-2.5 rounded-xl border border-bahaya/30 bg-bahaya-latar p-3">
      <Tersembunyi kemitraanId={kemitraanId} />
      <p className="text-sm leading-5 font-medium text-bahaya">{pertanyaan}</p>
      {/* Galat dari server (misalnya rak belum kosong) tampil di kotak yang sedang terbuka. */}
      {status.pesan && <Pesan jenis="galat">{status.pesan}</Pesan>}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setYakin(false)} className={kelasTombol("garis", true)}>
          Tidak jadi
        </button>
        <TombolKirim varian="bahaya" teksProses="Memproses…">{labelYakin}</TombolKirim>
      </div>
    </form>
  );
}

export function TombolBatalkan({ kemitraanId }: { kemitraanId: string }) {
  return (
    <TombolKonfirmasi
      aksi={batalkanPengajuan}
      kemitraanId={kemitraanId}
      label="Batalkan pengajuan"
      pertanyaan="Batalkan pengajuan ini? Toko tidak bisa menyetujuinya lagi. Kamu tetap bisa mengajukan ulang nanti."
      labelYakin="Ya, batalkan"
    />
  );
}

export function TombolAkhiri({ kemitraanId }: { kemitraanId: string }) {
  return (
    <TombolKonfirmasi
      aksi={akhiriKemitraan}
      kemitraanId={kemitraanId}
      label="Akhiri kemitraan"
      pertanyaan="Akhiri kemitraan ini? Hanya bisa bila rak sudah kosong dan semua nota lunas. Riwayat tetap tersimpan."
      labelYakin="Ya, akhiri"
    />
  );
}

// Setujui dan Tolak untuk usulan yang menunggu jawaban. Saat kolom tolak dibuka, tombol Setujui
// disembunyikan agar pengguna fokus pada satu keputusan dan tidak salah tekan.
export function TanggapiUsulan({
  kemitraanId,
  kontrakId,
  versi,
  labelTolak,
  keteranganTolak,
}: {
  kemitraanId: string;
  kontrakId: string;
  versi: number;
  labelTolak: string;
  keteranganTolak?: string;
}) {
  const [menolak, setMenolak] = useState(false);
  return (
    <div className={gabung("grid gap-2", !menolak && "lg:grid-cols-2")}>
      {!menolak && <TombolSetujui kemitraanId={kemitraanId} kontrakId={kontrakId} versi={versi} />}
      <TombolTolak
        kemitraanId={kemitraanId}
        kontrakId={kontrakId}
        labelTombol={labelTolak}
        keterangan={keteranganTolak}
        buka={menolak}
        setBuka={setMenolak}
      />
    </div>
  );
}
