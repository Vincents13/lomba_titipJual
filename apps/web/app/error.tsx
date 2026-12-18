"use client";

import Link from "next/link";
import { useEffect } from "react";
import { kelasTombol } from "@/components/ui/gaya";
import { KeadaanKosong } from "@/components/ui/keadaan-kosong";

// Batas galat untuk semua halaman: pesan dalam bahasa Indonesia, tanpa rincian teknis untuk
// pengguna. Rinciannya hanya dicatat di konsol (dan log server untuk galat dari server).
export default function GalatHalaman({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto grid min-h-[60dvh] max-w-lg content-center gap-6 px-4 py-10">
      <KeadaanKosong
        ikon="peringatan"
        judul="Halaman gagal dimuat"
        deskripsi={<>Coba muat ulang. Bila masih gagal, periksa koneksi internet atau hubungi CS lewat Pusat bantuan.{error.digest ? <><br />Kode: {error.digest}</> : null}</>}
        aksi={
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" onClick={reset} className={kelasTombol("utama", false, "px-5")}>Coba lagi</button>
            <Link href="/bantuan" className={kelasTombol("garis", false, "px-5")}>Pusat bantuan</Link>
          </div>
        }
      />
    </main>
  );
}
