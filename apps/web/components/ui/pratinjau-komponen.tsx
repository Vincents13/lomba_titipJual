"use client";

import { useState } from "react";
import { Kartu } from "./kartu";
import { LencanaStatus } from "./lencana-status";
import { Stepper } from "./stepper";
import { KeadaanKosong } from "./keadaan-kosong";
import { kelasTombol } from "./gaya";
import { rupiah } from "@/lib/format/angka";

// Pratinjau visual, tidak membaca atau mengubah stok maupun nota di database.
export function PratinjauKomponen() {
  const [jumlah, setJumlah] = useState(8);
  return (
    <main className="mx-auto grid max-w-6xl gap-4 px-4 py-6 lg:px-8">
      <header>
        <p className="text-sm font-semibold text-aksen-tua">Design System · development</p>
        <h1 className="text-2xl font-bold">Komponen TitipJual</h1>
        <p className="mt-1 text-sm text-redup">Contoh visual saja, bukan data transaksi.</p>
      </header>
      <div className="grid gap-4 md:grid-cols-2">
        <Kartu className="grid content-start gap-4">
          <h2 className="font-bold">Lencana status</h2>
          <div className="flex flex-wrap gap-2">
            <LencanaStatus jenis="sukses" ikon="centang">Lunas</LencanaStatus>
            <LencanaStatus jenis="tunggu">Menunggu konfirmasi</LencanaStatus>
            <LencanaStatus jenis="bahaya">Terlambat</LencanaStatus>
            <LencanaStatus>Belum ada rating</LencanaStatus>
            <LencanaStatus jenis="aksen" ikon="lencana">Sedang Merintis</LencanaStatus>
          </div>
        </Kartu>
        <Kartu className="grid content-start gap-3">
          <h2 className="font-bold">Stepper jumlah</h2>
          <Stepper label="Sisa di rak" nilai={jumlah} onChange={setJumlah} max={28} />
          <p className="text-sm text-redup">Contoh: dititip 30, retur 2, ditarik 0.</p>
          <p className="font-semibold">Terjual {28 - jumlah} bungkus · {rupiah((28 - jumlah) * 9600)}</p>
        </Kartu>
        <Kartu>
          <KeadaanKosong ikon="pin" judul="Belum ada toko di radius ini" deskripsi="Coba perluas radius atau kurangi filter agar lebih banyak toko muncul." aksi={<button type="button" className={kelasTombol("garis")} onClick={() => setJumlah(8)}>Reset contoh</button>} />
        </Kartu>
      </div>
    </main>
  );
}
