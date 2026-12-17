"use client";

import { useRouter } from "next/navigation";
import { useActionState, useId, useState } from "react";
import { useFormStatus } from "react-dom";
import { Kolom, Masukan, keteranganKolom } from "@/components/ui/kolom";
import { kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { Pesan } from "@/components/ui/pesan";
import { Stepper } from "@/components/ui/stepper";
import { TombolKirim } from "@/components/ui/tombol-kirim";
import type { StatusAksiNota } from "@/server/nota/actions";
import { Lembar } from "./lembar";

// Satu produk di lembar "Ada yang tidak sesuai". `kunci` dikirim sebagai isian "produk":
// id produk untuk toko berakun, nama produk untuk halaman tautan (yang tidak memuat id).
export type ProdukSelisih = { kunci: string; nama: string; satuan: string; dititip: number; sisaUmkm: number };

type Aksi = (sebelumnya: StatusAksiNota, formData: FormData) => Promise<StatusAksiNota>;

// Galat dari database (misalnya versi lama karena UMKM baru merevisi) beserta tombol muat ulang,
// karena struk yang terlihat sudah tidak berlaku.
export function GalatMuatUlang({ pesan }: { pesan: string }) {
  const router = useRouter();
  return (
    <div className="grid gap-2">
      <Pesan jenis="galat">{pesan}</Pesan>
      <button type="button" onClick={() => router.refresh()} className={kelasTombol("teks", false, "justify-self-start")}>
        <Ikon nama="putar" />
        Muat ulang
      </button>
    </div>
  );
}

// Tombol kirim lembar sanggah: seperti TombolKirim, tetapi bisa nonaktif sebelum ada perubahan.
function TombolKirimSelisih({ nonaktif }: { nonaktif: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={nonaktif || pending} aria-busy={pending} className={kelasTombol("utama", true)}>
      {pending ? (
        <>
          <Ikon nama="putar" className="animate-spin" />
          Mengirim…
        </>
      ) : (
        <>
          <Ikon nama="kirim" />
          Kirim selisih ke UMKM
        </>
      )}
    </button>
  );
}

// Panel nota menunggu konfirmasi (toko berakun dan halaman tautan toko mandiri):
// "Sesuai, konfirmasi" dan lembar "Ada yang tidak sesuai". `isian` adalah isian tersembunyi
// yang dikirim bersama kedua form (misalnya notaId atau token, dan versi).
export function PanelKonfirmasi({
  aksiKonfirmasi,
  aksiSanggah,
  isian,
  produk,
}: {
  aksiKonfirmasi: Aksi;
  aksiSanggah: Aksi;
  isian: Record<string, string>;
  produk: ProdukSelisih[];
}) {
  const [konfirmasi, kirimKonfirmasi] = useActionState<StatusAksiNota, FormData>(aksiKonfirmasi, {});
  const [sanggah, kirimSanggah] = useActionState<StatusAksiNota, FormData>(aksiSanggah, {});
  const [lembar, setLembar] = useState(false);
  const [sisa, setSisa] = useState<Record<string, number>>(() =>
    Object.fromEntries(produk.map((p) => [p.kunci, p.sisaUmkm])),
  );
  const [catatan, setCatatan] = useState("");
  const idCatatan = useId();

  const adaPerubahan = produk.some((p) => sisa[p.kunci] !== p.sisaUmkm) || catatan.trim() !== "";
  const isianTersembunyi = Object.entries(isian).map(([nama, nilai]) => (
    <input key={nama} type="hidden" name={nama} value={nilai} />
  ));

  return (
    <div className="grid gap-3">
      {konfirmasi.pesan && <GalatMuatUlang pesan={konfirmasi.pesan} />}
      <form action={kirimKonfirmasi}>
        {isianTersembunyi}
        <TombolKirim ikon="centang" teksProses="Mengonfirmasi…">
          Sesuai, konfirmasi
        </TombolKirim>
      </form>
      <button type="button" onClick={() => setLembar(true)} className={kelasTombol("garis", true)}>
        Ada yang tidak sesuai
      </button>

      <Lembar terbuka={lembar} onTutup={() => setLembar(false)} kecil="Laporkan selisih" judul="Barang belum laku menurut toko">
        <form action={kirimSanggah} className="grid gap-4">
          {isianTersembunyi}
          {produk.map((p) => (
            <div key={p.kunci} className="grid gap-1.5">
              <input type="hidden" name="produk" value={p.kunci} />
              <input type="hidden" name="sisa" value={sisa[p.kunci]} />
              <Stepper
                label={produk.length > 1 ? p.nama : "Belum laku"}
                nilai={sisa[p.kunci]}
                onChange={(nilai) => setSisa((lama) => ({ ...lama, [p.kunci]: nilai }))}
                min={0}
                max={p.dititip}
              />
              <p className="text-[13px] text-redup tabular-nums">
                Dicatat UMKM belum laku {p.sisaUmkm} {p.satuan} dari {p.dititip} (masih di rak + dibawa pulang)
              </p>
            </div>
          ))}
          <Kolom id={idCatatan} label="Catatan">
            <Masukan
              {...keteranganKolom(idCatatan)}
              name="catatan"
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              maxLength={500}
            />
          </Kolom>
          {sanggah.pesan && <GalatMuatUlang pesan={sanggah.pesan} />}
          <TombolKirimSelisih nonaktif={!adaPerubahan} />
        </form>
      </Lembar>
    </div>
  );
}
