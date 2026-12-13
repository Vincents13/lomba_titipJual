"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Ikon } from "@/components/ui/ikon";
import { gabung, kelasMasukan, kelasTombol } from "@/components/ui/gaya";
import { Pesan } from "@/components/ui/pesan";
import { TombolKirim } from "@/components/ui/tombol-kirim";
import { ajakTitip, tolakAjakan } from "@/server/kemitraan/actions";

// Toko: tombol "Ajak titip" pada kartu produk di Cari produk. Tekan pertama membuka kolom pesan
// singkat; setelah terkirim, kartu menunjukkan bahwa ajakan sedang menunggu jawaban UMKM.
export function AjakTitip({
  umkmId,
  produkId,
  namaUmkm,
  hubungan,
  menerimaTitipan,
}: {
  umkmId: string;
  produkId: string;
  namaUmkm: string;
  hubungan?: "menunggu" | "bermitra";
  menerimaTitipan: boolean;
}) {
  const [status, aksi] = useActionState(ajakTitip, {});
  const [buka, setBuka] = useState(false);
  const [panjang, setPanjang] = useState(0);

  if (hubungan === "bermitra") {
    return (
      <p className="flex items-center gap-2 rounded-xl bg-sukses-latar px-3 py-2.5 text-sm font-semibold text-sukses">
        <Ikon nama="centang" ukuran={18} /> Sudah bermitra atau ada pengajuan berjalan
      </p>
    );
  }
  if (hubungan === "menunggu" || status.berhasil) {
    return (
      <p role="status" className="flex items-start gap-2 rounded-xl bg-tunggu-latar px-3 py-2.5 text-sm text-tunggu">
        <Ikon nama="kirim" ukuran={18} className="mt-0.5 shrink-0" />
        <span>
          <span className="font-semibold">Ajakan terkirim.</span> Kamu dapat notifikasi saat {namaUmkm} mengajukan titip.
        </span>
      </p>
    );
  }
  if (!menerimaTitipan) {
    return (
      <p className="text-sm text-redup">
        Tokomu sedang tidak menerima titipan.{" "}
        <Link href="/toko/profil" className="font-semibold text-aksen-tua underline underline-offset-2">
          Nyalakan di Aturan titipan
        </Link>{" "}
        untuk mengajak UMKM.
      </p>
    );
  }
  if (!buka) {
    return (
      <button type="button" onClick={() => setBuka(true)} className={kelasTombol("utama", true)}>
        <Ikon nama="kirim" /> Ajak titip
      </button>
    );
  }
  return (
    <form action={aksi} className="grid gap-2 rounded-xl border border-garis p-3">
      <input type="hidden" name="umkmId" value={umkmId} />
      <input type="hidden" name="produkId" value={produkId} />
      <label className="grid gap-1.5">
        <span className="text-sm font-semibold">Pesan untuk {namaUmkm} (opsional)</span>
        <textarea
          name="pesan"
          rows={2}
          maxLength={300}
          onChange={(e) => setPanjang(e.target.value.length)}
          placeholder="Contoh: Rak camilan kami masih kosong, pengunjungnya banyak mahasiswa."
          className={gabung(kelasMasukan, "min-h-20 py-3 leading-6")}
        />
        <span className="text-xs text-redup">
          {panjang}/300. {namaUmkm} akan mengisi harga setor dan mengirim pengajuan bila tertarik.
        </span>
      </label>
      {status.pesan && <Pesan jenis="galat">{status.pesan}</Pesan>}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setBuka(false)} className={kelasTombol("garis", true)}>
          Batal
        </button>
        <TombolKirim ikon="kirim" teksProses="Mengirim…">
          Kirim ajakan
        </TombolKirim>
      </div>
    </form>
  );
}

// UMKM: tolak ajakan. Tekan pertama meminta konfirmasi agar tidak tertekan tanpa sengaja.
export function TombolTolakAjakan({ ajakanId, namaToko }: { ajakanId: string; namaToko: string }) {
  const [status, aksi] = useActionState(tolakAjakan, {});
  const [buka, setBuka] = useState(false);

  if (!buka) {
    return (
      <button type="button" onClick={() => setBuka(true)} className={kelasTombol("teks", false, "text-bahaya")}>
        Tolak ajakan
      </button>
    );
  }
  return (
    <form action={aksi} className="grid gap-2 rounded-xl border border-garis bg-white p-3">
      <input type="hidden" name="ajakanId" value={ajakanId} />
      <p className="text-sm">
        {namaToko} akan diberi tahu bahwa kamu belum bisa menitip. Mereka baru bisa mengajak lagi setelah 7 hari.
      </p>
      {status.pesan && <Pesan jenis="galat">{status.pesan}</Pesan>}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setBuka(false)} className={kelasTombol("garis", true)}>
          Kembali
        </button>
        <TombolKirim ikon="silang" varian="bahaya" teksProses="Menolak…">
          Ya, tolak
        </TombolKirim>
      </div>
    </form>
  );
}
