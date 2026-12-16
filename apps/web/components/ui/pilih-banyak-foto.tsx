"use client";

import { useEffect, useId, useRef, useState, type ChangeEvent } from "react";
import { Ikon } from "./ikon";
import { gabung } from "./gaya";
import { perkecil } from "./pilih-foto";

type Props = {
  nama: string;
  judul: string;
  keterangan: string;
  maks?: number;
  galat?: string;
};

// Beberapa foto sekaligus (misalnya foto toko). Tetap <input type="file" multiple> asli agar ikut
// terkirim ke Server Action; tiap foto diperkecil di browser dulu. Foto pertama menjadi foto utama.
export function PilihBanyakFoto({ nama, judul, keterangan, maks = 8, galat }: Props) {
  const id = useId();
  const masukan = useRef<HTMLInputElement>(null);
  const [foto, setFoto] = useState<{ file: File; url: string }[]>([]);
  const [sibuk, setSibuk] = useState(false);

  // Pasang ulang daftar file ke input setiap berubah (juga setelah form di-reset oleh React).
  useEffect(() => {
    const el = masukan.current;
    if (!el || typeof DataTransfer === "undefined") return;
    const pasang = () => {
      const wadah = new DataTransfer();
      for (const f of foto) wadah.items.add(f.file);
      el.files = wadah.files;
    };
    pasang();
    const form = el.form;
    const pulihkan = () => setTimeout(pasang, 0);
    form?.addEventListener("reset", pulihkan);
    return () => form?.removeEventListener("reset", pulihkan);
  }, [foto]);

  useEffect(() => () => foto.forEach((f) => URL.revokeObjectURL(f.url)), [foto]);

  async function tambah(e: ChangeEvent<HTMLInputElement>) {
    const baru = Array.from(e.currentTarget.files ?? []);
    if (baru.length === 0) return;
    setSibuk(true);
    const kecil = await Promise.all(baru.map(perkecil));
    setFoto((lama) => {
      // File baru dipilih lewat input yang sama; gabungkan dengan yang sudah ada.
      const sisa = lama.filter((l) => !baru.includes(l.file));
      return [...sisa, ...kecil.map((file) => ({ file, url: URL.createObjectURL(file) }))].slice(0, maks);
    });
    setSibuk(false);
  }

  function hapus(i: number) {
    setFoto((lama) => lama.filter((_, j) => j !== i));
  }

  return (
    <div className="grid gap-2">
      <div className="flex items-end justify-between">
        <p className="text-sm font-semibold text-tinta">{judul}</p>
        <p className="text-[13px] text-redup">{foto.length}/{maks}</p>
      </div>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {foto.map((f, i) => (
          <li key={f.url} className="relative aspect-square overflow-hidden rounded-xl bg-krem">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={f.url} alt={`Foto ${i + 1}`} className="size-full object-cover" />
            {i === 0 && <span className="absolute bottom-1.5 left-1.5 rounded-md bg-tinta/80 px-1.5 py-0.5 text-[11px] font-semibold text-white">Utama</span>}
            <button type="button" onClick={() => hapus(i)} aria-label={`Hapus foto ${i + 1}`}
              className="absolute top-1 right-1 grid size-9 place-items-center rounded-full bg-white/90 text-bahaya">
              <Ikon nama="silang" ukuran={16} />
            </button>
          </li>
        ))}
        {foto.length < maks && (
          <li>
            <label htmlFor={id} className={gabung(
              "grid aspect-square cursor-pointer place-items-center rounded-xl border-2 border-dashed text-center text-[13px] font-semibold",
              galat ? "border-bahaya text-bahaya" : "border-garis-isian text-redup hover:border-aksen hover:text-aksen-tua",
            )}>
              <span className="grid justify-items-center gap-1">
                <Ikon nama={sibuk ? "putar" : "kamera"} ukuran={22} className={sibuk ? "animate-spin" : undefined} />
                {sibuk ? "Memproses…" : "Tambah foto"}
              </span>
            </label>
          </li>
        )}
      </ul>
      <input ref={masukan} id={id} type="file" name={nama} accept="image/jpeg,image/png,image/webp" multiple onChange={tambah} className="sr-only" />
      <p className={gabung("text-[13px]", galat ? "font-medium text-bahaya" : "text-redup")}>{galat ?? keterangan}</p>
    </div>
  );
}
