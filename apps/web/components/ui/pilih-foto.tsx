"use client";

import { useEffect, useId, useRef, useState, type ChangeEvent } from "react";
import { Ikon } from "./ikon";
import { gabung } from "./gaya";

type Props = {
  nama: string;
  judul: string;
  keterangan: string;
  galat?: string;
};

const SISI_MAKS = 1280;
const KUALITAS = 0.82;

// Foto dari HP biasanya 3–8 MB. Diperkecil di browser menjadi JPEG maks. 1280 px
// (sekitar 150–400 KB) supaya unggahan cepat di sinyal lemah dan hemat kuota.
export async function perkecil(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  try {
    const gambar = await createImageBitmap(file);
    const skala = Math.min(1, SISI_MAKS / Math.max(gambar.width, gambar.height));
    if (skala === 1 && file.size < 400_000) return file;

    const kanvas = document.createElement("canvas");
    kanvas.width = Math.round(gambar.width * skala);
    kanvas.height = Math.round(gambar.height * skala);
    kanvas.getContext("2d")?.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
    gambar.close();

    const blob = await new Promise<Blob | null>((selesai) => kanvas.toBlob(selesai, "image/jpeg", KUALITAS));
    if (!blob) return file;
    const namaBaru = file.name.replace(/\.[^.]+$/, "") + ".jpg";
    return new File([blob], namaBaru, { type: "image/jpeg" });
  } catch {
    // Format yang tidak bisa dibaca browser (misalnya HEIC di Chrome) dikirim apa adanya;
    // server menolaknya dengan pesan yang jelas.
    return file;
  }
}

// Kartu unggah foto seperti di prototipe. Tetap <input type="file"> asli agar ikut terkirim
// bersama form ke Server Action. Di HP, pengguna bisa memilih kamera atau galeri.
export function PilihFoto({ nama, judul, keterangan, galat }: Props) {
  const id = useId();
  const masukan = useRef<HTMLInputElement>(null);
  const [pratinjau, setPratinjau] = useState<string | null>(null);
  const [sedangProses, setSedangProses] = useState(false);
  const fotoTerpilih = useRef<File | null>(null);

  // React mereset form setelah Server Action selesai. Bila server menolak isian lain
  // (misalnya harga salah), foto yang sudah dipilih dipasang lagi agar tidak perlu memilih ulang.
  useEffect(() => {
    const elemen = masukan.current;
    const form = elemen?.form;
    if (!elemen || !form) return;
    const pulihkan = () => {
      const foto = fotoTerpilih.current;
      if (!foto || typeof DataTransfer === "undefined") {
        setPratinjau(null);
        return;
      }
      // Event reset terjadi sebelum isian dikosongkan, jadi pemulihan ditunda sebentar.
      setTimeout(() => {
        const wadah = new DataTransfer();
        wadah.items.add(foto);
        elemen.files = wadah.files;
      }, 0);
    };
    form.addEventListener("reset", pulihkan);
    return () => form.removeEventListener("reset", pulihkan);
  }, []);

  useEffect(() => {
    return () => {
      if (pratinjau) URL.revokeObjectURL(pratinjau);
    };
  }, [pratinjau]);

  async function saatPilih(e: ChangeEvent<HTMLInputElement>) {
    const elemen = e.currentTarget;
    const asli = elemen.files?.[0];
    if (!asli) {
      fotoTerpilih.current = null;
      setPratinjau(null);
      return;
    }

    setSedangProses(true);
    const kecil = await perkecil(asli);
    if (kecil !== asli && typeof DataTransfer !== "undefined") {
      const wadah = new DataTransfer();
      wadah.items.add(kecil);
      elemen.files = wadah.files;
    }
    fotoTerpilih.current = kecil;
    setPratinjau(URL.createObjectURL(kecil));
    setSedangProses(false);
  }

  return (
    // grid-cols-1 (minmax(0,1fr)) agar teks keterangan yang dipotong "…" tidak melebarkan kartu.
    <div className="grid grid-cols-1 gap-1.5">
      <label
        htmlFor={id}
        className={gabung(
          "flex min-h-[72px] cursor-pointer items-center gap-3 rounded-2xl border bg-white p-3 shadow-halus transition-colors",
          "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-aksen",
          galat ? "border-bahaya" : "border-transparent hover:border-garis lg:border-garis lg:shadow-none",
        )}
      >
        {pratinjau ? (
          // Pratinjau lokal (blob:), bukan gambar dari server, jadi <img> biasa cukup.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={pratinjau} alt="" className="size-12 shrink-0 rounded-xl object-cover" />
        ) : (
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-aksen-lembut text-aksen-tua">
            <Ikon nama="kamera" ukuran={22} />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-tinta">{judul}</span>
          <span className="block truncate text-[13px] leading-[18px] text-redup">
            {sedangProses ? "Menyiapkan foto…" : pratinjau ? "Foto siap. Ketuk untuk mengganti." : keterangan}
          </span>
        </span>
        <span className="shrink-0 text-aksen-tua">
          <Ikon nama={pratinjau ? "centang" : "unggah"} />
        </span>
        <input
          ref={masukan}
          id={id}
          name={nama}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={saatPilih}
          className="sr-only"
          aria-invalid={galat ? true : undefined}
          aria-describedby={galat ? `${id}-galat` : undefined}
        />
      </label>
      {galat && (
        <p id={`${id}-galat`} className="flex items-start gap-1.5 text-[13px] leading-[18px] font-medium text-bahaya">
          <Ikon nama="peringatan" ukuran={16} className="mt-px shrink-0" />
          {galat}
        </p>
      )}
    </div>
  );
}
