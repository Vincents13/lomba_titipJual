"use client";

import Link from "next/link";
import { useActionState } from "react";
import { kelasTombol } from "@/components/ui/gaya";
import { BilahAksi, IsiLangkah } from "@/components/ui/kerangka";
import { Kolom, Masukan, PilihanChip, keteranganKolom } from "@/components/ui/kolom";
import { Pesan } from "@/components/ui/pesan";
import { PilihFoto } from "@/components/ui/pilih-foto";
import { TombolKirim } from "@/components/ui/tombol-kirim";
import type { StatusForm } from "@/lib/auth/skema";
import { rapikanRibuanSaatKetik } from "@/lib/format/angka";
import { KATEGORI_PRODUK, LABEL_KATEGORI_PRODUK, daftarPilihan } from "@/lib/profil/pilihan";
import type { KolomProduk } from "@/lib/profil/skema";
import { simpanProdukPertama } from "@/server/profil/actions";

const PETUNJUK_SETOR = "Uang yang kamu terima per produk terjual. Bisa disepakati ulang di kontrak.";
const PETUNJUK_MASA = "Dipakai untuk menyarankan jarak toko.";

export function FormProdukPertama() {
  const [status, aksi] = useActionState<StatusForm<KolomProduk>, FormData>(simpanProdukPertama, {});
  const g = status.galat ?? {};
  const n = status.nilai ?? {};

  return (
    <form action={aksi} className="flex flex-1 flex-col" noValidate>
      <IsiLangkah>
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

          <Kolom id="hargaSetor" label="Harga setor ke toko" wajib galat={g.hargaSetor} petunjuk={PETUNJUK_SETOR}>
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
      </IsiLangkah>

      <BilahAksi>
        <TombolKirim ikon="centang" teksProses="Menyimpan…">
          Selesai
        </TombolKirim>
        <Link href="/umkm/mulai/selesai" className={kelasTombol("teks", true, "text-sm")}>
          Lewati, tambah produk nanti
        </Link>
      </BilahAksi>
    </form>
  );
}
