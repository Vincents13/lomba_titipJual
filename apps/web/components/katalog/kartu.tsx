import Link from "next/link";
import type { ReactNode } from "react";
import { Foto } from "@/components/alur/jelajah";
import { Ikon } from "@/components/ui/ikon";
import { rupiah } from "@/lib/format/angka";
import { teksJarak } from "@/lib/katalog/filter";
import { LABEL_JENIS_TOKO, LABEL_KATEGORI_PRODUK, type JenisToko, type KategoriProduk } from "@/lib/profil/pilihan";

// Kartu katalog (Jelajah, Cari toko, Cari produk). Arah desain "rapi seperti nota": produk tampil
// sebagai foto + teks di atas latar halaman tanpa bingkai kartu; toko tampil sebagai baris daftar
// bergaris pemisah. Angka laku memakai satu meter tipis yang sama di semua tempat.

export function MeterLaku({ persen, cukup }: { persen: number | null | undefined; cukup: boolean | undefined }) {
  if (persen === null || persen === undefined) {
    return <p className="text-[13px] text-samar">Belum ada data laku</p>;
  }
  // Ada data, tetapi kunjungan atau mitranya belum mencapai batas minimal penilaian.
  if (!cukup) return <p className="text-[13px] text-samar">Data laku belum cukup</p>;
  return (
    <p className="flex items-center gap-2 text-[13px]">
      <span aria-hidden className="h-1.5 w-14 overflow-hidden rounded-full bg-garis">
        <span className="block h-full rounded-full bg-hijau" style={{ width: `${Math.min(100, Math.max(4, persen))}%` }} />
      </span>
      <span><strong className="tabular-nums">{persen}%</strong> laku</span>
    </p>
  );
}

function Centang() {
  return (
    <span title="Terverifikasi admin" className="inline-grid size-4 shrink-0 place-items-center rounded-full bg-hijau text-white">
      <Ikon nama="centang" ukuran={10} />
      <span className="sr-only">Terverifikasi</span>
    </span>
  );
}

export type DataKartuProduk = {
  id: string;
  umkm_id: string;
  nama: string;
  kategori: string;
  satuan: string;
  harga_jual: number;
  fotoUrl: string | null;
  merintis: boolean;
  nilai: { persenLaku: number | null; cukup: boolean } | null;
  umkm: { nama_usaha: string; kota: string | null; kelurahan: string | null; terverifikasi_pada: string | null };
};

// Produk tanpa foto: ubin berwarna per kategori dengan inisial produk, supaya deretan kartu tanpa
// foto tetap bisa dibedakan dan tidak tampak seperti kotak kosong.
const WARNA_KATEGORI: Record<string, string> = {
  camilan: "bg-tunggu-latar text-tunggu",
  kue_basah: "bg-bahaya-latar text-bahaya-teks",
  kue_kering: "bg-[#efe3d3] text-[#6b4526]",
  minuman: "bg-info-latar text-info",
  makanan_berat: "bg-hijau-lembut text-hijau-tua",
};

function inisial(nama: string): string {
  return nama.split(/\s+/).filter(Boolean).slice(0, 2).map((k) => k[0]!.toUpperCase()).join("");
}

function FotoProduk({ p }: { p: DataKartuProduk }) {
  if (p.fotoUrl) {
    return <Foto url={p.fotoUrl} alt={`Foto ${p.nama}`} ikon="paket" className="aspect-[4/3] w-full rounded-xl transition-[filter] group-hover:brightness-95" />;
  }
  const warna = WARNA_KATEGORI[p.kategori] ?? "bg-netral-latar text-netral-teks";
  return (
    <div aria-hidden className={`relative grid aspect-[4/3] w-full place-items-center overflow-hidden rounded-xl ${warna}`}>
      <span className="text-[40px] leading-none font-bold tracking-tight opacity-80">{inisial(p.nama)}</span>
      <span className="absolute bottom-2 left-2.5 text-[11px] font-semibold opacity-75">
        {LABEL_KATEGORI_PRODUK[p.kategori as KategoriProduk] ?? "Produk"}
      </span>
    </div>
  );
}

export function KartuProduk({ p, href, tambahan, aksi }: { p: DataKartuProduk; href?: string; tambahan?: ReactNode; aksi?: ReactNode }) {
  return (
    <article className="flex min-w-0 flex-col gap-2">
      <Link href={href ?? `/jelajah/umkm/${p.umkm_id}#produk-${p.id}`} className="group grid content-start gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-hijau">
        <FotoProduk p={p} />
        <div className="grid gap-0.5 px-0.5">
          <h3 className="line-clamp-2 text-[15px] leading-snug font-semibold group-hover:underline group-hover:underline-offset-2">{p.nama}</h3>
          <p className="text-[17px] font-bold tabular-nums">
            {rupiah(p.harga_jual)}<span className="text-[13px] font-normal text-redup">/{p.satuan}</span>
          </p>
          <p className="flex min-w-0 items-center gap-1 text-[13px] text-redup">
            <span className="truncate">{p.umkm.nama_usaha}</span>
            {p.umkm.terverifikasi_pada && <Centang />}
          </p>
          <p className="truncate text-[13px] text-samar">
            {p.umkm.kota ?? p.umkm.kelurahan}
            {p.merintis && <>{p.umkm.kota || p.umkm.kelurahan ? " · " : ""}<span className="font-semibold text-tunggu">Sedang Merintis</span></>}
          </p>
          <div className="mt-1"><MeterLaku persen={p.nilai?.persenLaku} cukup={p.nilai?.cukup} /></div>
          {tambahan}
        </div>
      </Link>
      {aksi && <div className="mt-auto pt-1">{aksi}</div>}
    </article>
  );
}

export type DataKartuToko = {
  id: string;
  nama: string;
  jenis: JenisToko;
  kelurahan: string | null;
  kota: string | null;
  komisi_persen: number | null;
  menerima_titipan: boolean;
  terverifikasi_pada: string | null;
  fotoUrl: string | null;
  jarakKm: number | null;
  nilai: { persenLaku: number | null; cukup: boolean } | null;
};

export function DaftarToko({ children, label }: { children: ReactNode; label: string }) {
  return <ul aria-label={label} className="divide-y divide-garis rounded-2xl bg-white px-4">{children}</ul>;
}

export function BarisToko({ t, href, tambahan, aksi }: { t: DataKartuToko; href?: string; tambahan?: ReactNode; aksi?: ReactNode }) {
  return (
    <li className={t.menerima_titipan ? "" : "opacity-70"}>
      <Link href={href ?? `/jelajah/toko/${t.id}`} className="group flex gap-3 py-3.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hijau">
        <Foto url={t.fotoUrl} alt={`Foto ${t.nama}`} ikon="toko" className="size-20 shrink-0 rounded-xl" />
        <div className="grid min-w-0 flex-1 content-start gap-1">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="flex min-w-0 items-center gap-1.5 font-semibold">
              <span className="truncate group-hover:underline group-hover:underline-offset-2">{t.nama}</span>
              {t.terverifikasi_pada && <Centang />}
            </h3>
            {t.jarakKm !== null && <span className="shrink-0 text-sm font-bold tabular-nums">{teksJarak(t.jarakKm)}</span>}
          </div>
          <p className="truncate text-[13px] text-redup">
            {LABEL_JENIS_TOKO[t.jenis]}{t.kelurahan || t.kota ? `, ${[t.kelurahan, t.kota].filter(Boolean).join(", ")}` : ""}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <p className="text-[13px]">Komisi <strong className="tabular-nums">{t.komisi_persen ?? 20}%</strong></p>
            <MeterLaku persen={t.nilai?.persenLaku} cukup={t.nilai?.cukup} />
          </div>
          {!t.menerima_titipan && <p className="text-[13px] font-semibold text-tunggu">Sedang tidak menerima titipan</p>}
          {tambahan}
        </div>
      </Link>
      {aksi}
    </li>
  );
}
