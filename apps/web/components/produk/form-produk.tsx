"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { kelasTombol } from "@/components/ui/gaya";

import { Kolom, Masukan, PilihanChip, keteranganKolom } from "@/components/ui/kolom";
import { Pesan } from "@/components/ui/pesan";
import { PilihFoto } from "@/components/ui/pilih-foto";
import { TombolKirim } from "@/components/ui/tombol-kirim";
import type { StatusForm } from "@/lib/auth/skema";
import { rapikanRibuanSaatKetik } from "@/lib/format/angka";
import { KATEGORI_PRODUK, LABEL_KATEGORI_PRODUK, daftarPilihan } from "@/lib/profil/pilihan";
import type { KolomProduk } from "@/lib/profil/skema";
import { simpanProduk } from "@/server/produk/actions";
import type { ProdukSaya } from "@/server/produk/queries";
import { angkaDariTeks, rupiah } from "@/lib/format/angka";

const PETUNJUK_SETOR = "Uang yang kamu terima per produk terjual. Sama untuk semua toko.";
const PETUNJUK_MASA = "Dipakai untuk menyarankan jarak toko.";

export function FormProduk({ produk }: { produk?: ProdukSaya }) {
  const awal: Partial<Record<KolomProduk, string>> = produk ? { nama: produk.nama, kategori: produk.kategori, hargaJual: String(produk.harga_jual), hargaSetor: String(produk.harga_setor_standar), modal: produk.modal == null ? "" : String(produk.modal), masaSimpan: String(produk.masa_simpan_hari), noPirt: produk.no_pirt ?? "", halal: produk.sertifikat_halal ?? "" } : {};
  const [harga, setHarga] = useState({ jual: produk?.harga_jual, setor: produk?.harga_setor_standar, modal: produk?.modal ?? undefined });
  const [status, aksi] = useActionState<StatusForm<KolomProduk>, FormData>(simpanProduk.bind(null, produk?.id ?? null), {});
  const g = status.galat ?? {};
  const n = status.nilai ?? awal;

  return (
    <form action={aksi} className="grid gap-4" noValidate onChange={e => {
      const f = new FormData(e.currentTarget);
      setHarga({ jual: angkaDariTeks(f.get("hargaJual")), setor: angkaDariTeks(f.get("hargaSetor")), modal: angkaDariTeks(f.get("modal")) });
    }}>
      <div className="grid gap-4">
        {produk?.fotoUrl && <img src={produk.fotoUrl} alt="Foto produk saat ini" className="h-32 w-32 rounded-xl object-cover" />}
        <PilihFoto
          nama="foto"
          judul="Foto produk"
          keterangan="Ambil foto kemasan dari depan"
          galat={g.foto}
        />

        <div key={JSON.stringify(n)} className="grid gap-4">
          <Kolom id="nama" label="Nama produk" galat={g.nama}>
            <Masukan
              {...keteranganKolom("nama", g.nama)}
              name="nama"
              autoCapitalize="sentences"
              placeholder="Contoh: Keripik Tempe"
              defaultValue={n.nama}
              required
            />
          </Kolom>

          <PilihanChip
            nama="kategori"
            jenis="radio"
            label="Kategori"
            pilihan={daftarPilihan(KATEGORI_PRODUK, LABEL_KATEGORI_PRODUK)}
            terpilih={n.kategori ? [n.kategori] : []}
            galat={g.kategori}
          />

          <div className="grid grid-cols-2 gap-3">
            <Kolom id="hargaJual" label="Harga jual" galat={g.hargaJual}>
              <Masukan
                {...keteranganKolom("hargaJual", g.hargaJual)}
                name="hargaJual"
                inputMode="numeric"
                onInput={rapikanRibuanSaatKetik}
                awalan="Rp"
                placeholder="12.000"
                defaultValue={n.hargaJual}
                required
              />
            </Kolom>
            <Kolom id="modal" label="Modal" galat={g.modal}>
              <Masukan
                {...keteranganKolom("modal", g.modal)}
                name="modal"
                inputMode="numeric"
                onInput={rapikanRibuanSaatKetik}
                awalan="Rp"
                placeholder="6.500"
                defaultValue={n.modal}
              />
            </Kolom>
          </div>

          <Kolom id="hargaSetor" label="Harga setor ke UMKM" wajib galat={g.hargaSetor} petunjuk={PETUNJUK_SETOR}>
            <Masukan
              {...keteranganKolom("hargaSetor", g.hargaSetor, PETUNJUK_SETOR)}
              name="hargaSetor"
              inputMode="numeric"
              onInput={rapikanRibuanSaatKetik}
              awalan="Rp"
              placeholder="9.600"
              defaultValue={n.hargaSetor}
              required
            />
          </Kolom>

          <Kolom id="masaSimpan" label="Masa simpan dalam hari" wajib galat={g.masaSimpan} petunjuk={PETUNJUK_MASA}>
            <Masukan
              {...keteranganKolom("masaSimpan", g.masaSimpan, PETUNJUK_MASA)}
              name="masaSimpan"
              inputMode="numeric"
              akhiran="hari"
              placeholder="60"
              defaultValue={n.masaSimpan}
              required
            />
          </Kolom>

          <div className="grid grid-cols-2 gap-3">
            <Kolom id="noPirt" label="PIRT (opsional)" galat={g.noPirt}>
              <Masukan
                {...keteranganKolom("noPirt", g.noPirt)}
                name="noPirt"
                placeholder="Nomor PIRT"
                defaultValue={n.noPirt}
              />
            </Kolom>
            <Kolom id="halal" label="Halal (opsional)" galat={g.halal}>
              <Masukan
                {...keteranganKolom("halal", g.halal)}
                name="halal"
                placeholder="Nomor sertifikat"
                defaultValue={n.halal}
              />
            </Kolom>
          </div>
        </div>

        {status.pesan && <Pesan jenis="galat">{status.pesan}</Pesan>}
      <div className="grid gap-2 rounded-2xl bg-white p-4 shadow-halus" aria-live="polite">
          <h2 className="font-bold">Perkiraan untung per produk</h2>
          {harga.jual !== undefined && harga.setor !== undefined && harga.setor > 0 && harga.setor <= harga.jual ? <>
            <p>Bagian toko: {rupiah(harga.jual - harga.setor)}</p>
            <p className="font-semibold">Untung UMKM: {harga.modal === undefined ? "Isi modal terlebih dahulu" : rupiah(harga.setor - harga.modal)}</p>
          </> : <p className="text-sm text-redup">Isi harga jual dan harga setor yang valid.</p>}
          <p className="text-xs text-redup">Per produk terjual. Harga baru berlaku untuk pengantaran berikutnya; barang yang sudah di rak tetap memakai harga saat diantar.</p>
        </div>
      </div>

      <div className="grid gap-2">
        <TombolKirim ikon="centang" teksProses="Menyimpan…">
          Simpan produk
        </TombolKirim>
        <Link href="/umkm/akun/produk" className={kelasTombol("teks", true, "text-sm")}>
          Batal
        </Link>
      </div>
    </form>
  );
}
