"use client";

import { useState } from "react";
import { kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { Pesan } from "@/components/ui/pesan";
import type { StatusNota, StatusTampilNota } from "@/lib/nota";
import { konfirmasiLewatTautan, sanggahLewatTautan, tandaiBayarLewatTautan } from "@/server/tautan/actions";
import { FormBayar } from "./form-bayar";
import { Lembar } from "./lembar";
import { PanelKonfirmasi, type ProdukSelisih } from "./panel-konfirmasi";

// Panel aksi halaman tautan untuk toko mandiri (tanpa login). Token ikut sebagai isian
// tersembunyi; server memeriksanya lagi di setiap aksi.
export function AksiNotaTautan({
  token,
  nomor,
  total,
  versi,
  status,
  statusTampil,
  produk,
}: {
  token: string;
  nomor: string;
  total: number;
  versi: number;
  status: StatusNota;
  statusTampil: StatusTampilNota;
  produk: ProdukSelisih[];
}) {
  const [lembarBayar, setLembarBayar] = useState(false);

  if (status === "menunggu_konfirmasi") {
    return (
      <PanelKonfirmasi
        aksiKonfirmasi={konfirmasiLewatTautan}
        aksiSanggah={sanggahLewatTautan}
        isian={{ token, versi: String(versi) }}
        produk={produk}
      />
    );
  }

  if (status === "disanggah") {
    return <Pesan jenis="info">Kamu melaporkan selisih. Menunggu UMKM merevisi hitungan.</Pesan>;
  }

  if (status === "dibayar_menurut_toko") {
    return <Pesan jenis="info">Pembayaran ditandai. Menunggu UMKM mengecek uangnya.</Pesan>;
  }

  if (status === "lunas") return null;

  // belum_dibayar (termasuk terlambat) dan bermasalah.
  return (
    <>
      <button type="button" onClick={() => setLembarBayar(true)} className={kelasTombol("utama", true)}>
        <Ikon nama="centang" />
        Tandai sudah dibayar
      </button>
      <Lembar terbuka={lembarBayar} onTutup={() => setLembarBayar(false)} judul={`Bayar nota ${nomor}`}>
        <FormBayar
          aksi={tandaiBayarLewatTautan}
          isian={{ token }}
          nomor={nomor}
          total={total}
          statusTampil={statusTampil}
          alasanBelumDiterima={null}
          denganKepalaKecil={false}
          denganBukti={false}
        />
      </Lembar>
    </>
  );
}
