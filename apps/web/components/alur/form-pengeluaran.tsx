"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { KotakRupiah } from "@/components/alur/angka";
import { Pesan } from "@/components/ui/pesan";
import { kelasTombol } from "@/components/ui/gaya";
import { KATEGORI_PENGELUARAN, type KategoriPengeluaran } from "@/lib/laporan/akuntansi";
import { catatPengeluaran, type HasilAksi } from "@/server/alur/actions";

export function FormPengeluaran({ peran, hariIni }: { peran: "umkm" | "toko"; hariIni: string }) {
  const [hasil, simpan, sibuk] = useActionState<HasilAksi, FormData>(catatPengeluaran, {});
  const [kategori, setKategori] = useState<KategoriPengeluaran>("transport");
  const [jumlah, setJumlah] = useState(0);
  const form = useRef<HTMLFormElement>(null);
  // Pesan berhasil hilang sendiri setelah 4 detik, supaya tidak tertinggal saat pengeluaran dihapus.
  const [tampilPesan, setTampilPesan] = useState(false);
  useEffect(() => {
    setTampilPesan(Boolean(hasil.pesan));
    if (hasil.berhasil) {
      setJumlah(0);
      form.current?.reset();
      const t = setTimeout(() => setTampilPesan(false), 4000);
      return () => clearTimeout(t);
    }
  }, [hasil]);

  return (
    <form ref={form} action={simpan} className="grid gap-3">
      <input type="hidden" name="peran" value={peran} />
      <input type="hidden" name="jumlah" value={jumlah} />
      <fieldset className="grid gap-1.5">
        <legend className="mb-1.5 text-sm font-semibold">Jenis</legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(KATEGORI_PENGELUARAN) as KategoriPengeluaran[]).map((k) => (
            <label key={k} className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-garis-isian bg-white px-4 text-sm has-checked:border-aksen has-checked:bg-aksen-lembut has-checked:font-semibold">
              <input type="radio" name="kategori" value={k} checked={kategori === k} onChange={() => setKategori(k)} className="sr-only" />
              {KATEGORI_PENGELUARAN[k]}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-2">
        <KotakRupiah id="jumlah-biaya" label="Jumlah" nilai={jumlah} onChange={setJumlah} />
        <div className="grid gap-1.5">
          <label htmlFor="tanggal-biaya" className="text-sm font-semibold">Tanggal</label>
          <input id="tanggal-biaya" name="tanggal" type="date" defaultValue={hariIni} max={hariIni}
            className="h-12 rounded-xl border border-garis-isian bg-white px-3" />
        </div>
      </div>
      <div className="grid gap-1.5">
        <label htmlFor="catatan-biaya" className="text-sm font-semibold">Catatan{kategori === "lainnya" ? "" : " (opsional)"}</label>
        <input id="catatan-biaya" name="catatan" maxLength={200} required={kategori === "lainnya"}
          className="h-12 rounded-xl border border-garis-isian bg-white px-3" />
      </div>
      {tampilPesan && hasil.pesan && <Pesan jenis={hasil.berhasil ? "sukses" : "galat"}>{hasil.pesan}</Pesan>}
      <button className={kelasTombol("utama", true)} disabled={sibuk || jumlah < 1}>Simpan pengeluaran</button>
    </form>
  );
}
