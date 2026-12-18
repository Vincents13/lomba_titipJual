"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { Ikon } from "@/components/ui/ikon";
import { gabung, kelasMasukan, kelasTombol } from "@/components/ui/gaya";
import { Pesan } from "@/components/ui/pesan";
import { TombolKirim } from "@/components/ui/tombol-kirim";
import { ajakTitip, tolakAjakan } from "@/server/kemitraan/actions";
import type { HubunganToko } from "@/server/kemitraan/ajakan";

// Toko: tombol "Ajak titip" pada kartu produk di Cari produk. Tombol membuka pop-up berisi pesan
// singkat (<dialog> bawaan: fokus terkunci, Esc dan klik di luar menutup), jadi kartu di sebelahnya
// tidak ikut memanjang. Setelah terkirim, kartu menunjukkan ajakan menunggu jawaban UMKM.
export function AjakTitip({
  umkmId,
  produkId,
  namaUmkm,
  namaProduk,
  hubungan,
  menerimaTitipan,
}: {
  umkmId: string;
  produkId: string;
  namaUmkm: string;
  namaProduk?: string;
  hubungan?: HubunganToko;
  menerimaTitipan: boolean;
}) {
  const [status, aksi] = useActionState(ajakTitip, {});
  const [panjang, setPanjang] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const tutup = () => dialog.current?.close();

  useEffect(() => {
    if (status.berhasil) dialog.current?.close();
  }, [status.berhasil]);

  if (hubungan === "bermitra") {
    return (
      <p className="flex min-h-10 items-center gap-1.5 text-[13px] font-semibold text-sukses">
        <Ikon nama="centang" ukuran={16} /> Sudah bermitra
      </p>
    );
  }
  if (hubungan === "diajukan") {
    return (
      <Link href="/toko" className="flex min-h-10 items-center gap-1.5 text-[13px] font-semibold text-tunggu underline-offset-2 hover:underline">
        <Ikon nama="jam" ukuran={16} className="shrink-0" /> Titipan menunggu jawabanmu
      </Link>
    );
  }
  if (hubungan === "menunggu" || status.berhasil) {
    return (
      <p role="status" className="flex min-h-10 items-center gap-1.5 text-[13px] text-tunggu" title={`Kamu dapat notifikasi saat ${namaUmkm} menitip.`}>
        <Ikon nama="kirim" ukuran={16} className="shrink-0" />
        <span className="font-semibold">Ajakan terkirim</span>
      </p>
    );
  }
  if (!menerimaTitipan) {
    // Pemberitahuan ada di atas halaman; kartu tidak mengulanginya.
    return null;
  }
  const idJudul = `judul-ajak-${produkId}`;
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className={kelasTombol("garis", true, "min-h-10 text-sm")}>
        Ajak titip
      </button>
      <dialog ref={dialog} aria-labelledby={idJudul}
        onClick={(e) => { if (e.target === e.currentTarget) tutup(); }}
        className="m-auto w-[min(92vw,440px)] rounded-2xl bg-white p-0 text-tinta backdrop:bg-tinta/50">
        <form action={aksi} className="grid gap-4 p-5">
          <input type="hidden" name="umkmId" value={umkmId} />
          <input type="hidden" name="produkId" value={produkId} />
          <div className="grid gap-1.5">
            <h2 id={idJudul} className="text-lg font-bold">Ajak {namaUmkm} titip</h2>
            <p className="text-sm text-redup">
              {namaProduk ? <>Untuk produk <strong className="text-tinta">{namaProduk}</strong>. </> : null}
              {namaUmkm} memutuskan mau titip atau tidak.
            </p>
          </div>
          <label className="grid gap-1.5">
            <span className="text-sm font-semibold">Pesan <span className="font-normal text-redup">(opsional)</span></span>
            <textarea
              name="pesan"
              rows={3}
              maxLength={300}
              onChange={(e) => setPanjang(e.target.value.length)}
              placeholder="Contoh: Rak camilan kami masih kosong."
              className={gabung(kelasMasukan, "min-h-20 resize-none px-3 py-2.5 text-sm leading-5")}
            />
            <span className="text-xs text-redup">{panjang}/300</span>
          </label>
          {status.pesan && <Pesan jenis="galat">{status.pesan}</Pesan>}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={tutup} className={kelasTombol("garis", true)}>Batal</button>
            <TombolKirim ikon="kirim" teksProses="Mengirim…">Kirim ajakan</TombolKirim>
          </div>
        </form>
      </dialog>
    </>
  );
}

// UMKM: tolak ajakan lewat pop-up konfirmasi (<dialog> bawaan browser: fokus terkunci di dalam,
// tombol Esc dan klik di luar menutup), supaya tidak tertekan tanpa sengaja.
export function TombolTolakAjakan({ ajakanId, namaToko }: { ajakanId: string; namaToko: string }) {
  const [status, aksi] = useActionState(tolakAjakan, {});
  const dialog = useRef<HTMLDialogElement>(null);
  const tutup = () => dialog.current?.close();

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className={kelasTombol("teks", false, "min-h-11 text-sm text-bahaya")}>
        Tolak ajakan
      </button>
      <dialog ref={dialog} aria-labelledby={`judul-tolak-${ajakanId}`}
        onClick={(e) => { if (e.target === e.currentTarget) tutup(); }}
        className="m-auto w-[min(92vw,420px)] rounded-2xl bg-white p-0 text-tinta backdrop:bg-tinta/50">
        <form action={aksi} className="grid gap-4 p-5">
          <input type="hidden" name="ajakanId" value={ajakanId} />
          <div className="grid gap-1.5">
            <h2 id={`judul-tolak-${ajakanId}`} className="text-lg font-bold">Tolak ajakan {namaToko}?</h2>
            <p className="text-sm text-redup">
              {namaToko} akan diberi tahu bahwa kamu belum bisa menitip. Mereka baru bisa mengajak lagi setelah 7 hari.
            </p>
          </div>
          {status.pesan && <Pesan jenis="galat">{status.pesan}</Pesan>}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={tutup} className={kelasTombol("garis", true)}>Batal</button>
            <TombolKirim varian="bahaya" teksProses="Menolak…">Ya, tolak</TombolKirim>
          </div>
        </form>
      </dialog>
    </>
  );
}
