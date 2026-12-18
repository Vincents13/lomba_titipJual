"use client";

import { useActionState } from "react";
import { kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { Pesan } from "@/components/ui/pesan";
import { PilihFoto } from "@/components/ui/pilih-foto";
import {
  hapusFotoGaleri, hapusFotoProduk, tambahFotoGaleri, tambahFotoProduk, type HasilAksi,
} from "@/server/alur/actions";

type Foto = { jalur: string; url: string };
type Aksi = (s: HasilAksi, f: FormData) => Promise<HasilAksi>;

function Tersembunyi({ isian }: { isian: Record<string, string> }) {
  return Object.entries(isian).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />);
}

function HapusFoto({ foto, aksiHapus, isian }: { foto: Foto; aksiHapus: Aksi; isian: Record<string, string> }) {
  const [hasil, aksi, sibuk] = useActionState<HasilAksi, FormData>(aksiHapus, {});
  return (
    <form action={aksi} className="absolute top-2 right-2">
      <Tersembunyi isian={isian} />
      <input type="hidden" name="jalur" value={foto.jalur} />
      <button disabled={sibuk} aria-label="Hapus foto ini" title={hasil.pesan}
        className="grid size-11 place-items-center rounded-full bg-white/90 text-bahaya hover:bg-white">
        <Ikon nama="silang" ukuran={20} />
      </button>
    </form>
  );
}

// Galeri foto (maksimal 8) untuk toko atau produk.
function GaleriFoto({ judul, keterangan, foto, aksiTambah, aksiHapus, isian = {}, maks = 8, altFoto }: {
  judul: string; keterangan: string; foto: Foto[]; aksiTambah: Aksi; aksiHapus: Aksi;
  isian?: Record<string, string>; maks?: number; altFoto: string;
}) {
  const [hasil, aksi, sibuk] = useActionState<HasilAksi, FormData>(aksiTambah, {});
  return (
    <section aria-label={judul} className="mb-24 grid gap-3 rounded-2xl bg-white p-4 lg:mb-0">
      <div>
        <h2 className="text-lg font-bold">{judul}</h2>
        <p className="text-sm text-redup">{keterangan} {foto.length}/{maks}</p>
      </div>
      {foto.length > 0 && (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {foto.map((f) => (
            <li key={f.jalur} className="relative aspect-square overflow-hidden rounded-xl bg-krem">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.url} alt={altFoto} className="size-full object-cover" />
              <HapusFoto foto={f} aksiHapus={aksiHapus} isian={isian} />
            </li>
          ))}
        </ul>
      )}
      {foto.length < maks && (
        <form action={aksi} className="grid gap-3" key={foto.length}>
          <Tersembunyi isian={isian} />
          <PilihFoto nama="foto" judul="Tambah foto" keterangan="JPG, PNG, atau WEBP. Diperkecil otomatis sebelum dikirim." />
          <button disabled={sibuk} className={kelasTombol("garis", true)}>{sibuk ? "Mengunggah…" : "Unggah foto"}</button>
        </form>
      )}
      {hasil.pesan && <Pesan jenis={hasil.berhasil ? "sukses" : "galat"}>{hasil.pesan}</Pesan>}
    </section>
  );
}

export function GaleriToko({ foto }: { foto: Foto[] }) {
  return (
    <GaleriFoto judul="Foto toko" keterangan="Foto rak, etalase, dan suasana toko. Tampil di halaman tokomu di Jelajah."
      foto={foto} aksiTambah={tambahFotoGaleri} aksiHapus={hapusFotoGaleri} altFoto="Foto toko" />
  );
}

export function GaleriProduk({ produkId, nama, foto }: { produkId: string; nama: string; foto: Foto[] }) {
  return (
    <GaleriFoto judul="Foto tambahan" keterangan="Foto kemasan, isi, atau cara penyajian. Tampil di halaman usahamu di Jelajah."
      foto={foto} aksiTambah={tambahFotoProduk} aksiHapus={hapusFotoProduk} isian={{ produkId }} altFoto={`Foto ${nama}`} />
  );
}
