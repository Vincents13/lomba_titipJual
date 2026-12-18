import { Angka, Halaman, JudulHalaman } from "@/components/alur/bersama";
import { DaftarTagihan } from "@/components/alur/tagihan";
import { rupiah } from "@/lib/format/angka";
import { daftarTagihan } from "@/server/alur/queries";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Tagihan · TitipJual" };

export default async function TagihanUmkm() {
  const { tagihan, hariIni } = await daftarTagihan("umkm");
  const terbuka = tagihan.filter((t) => t.status !== "lunas");
  return (
    <Halaman>
      <JudulHalaman judul="Tagihan" sub="Uang yang harus dibayar toko kepadamu, dikelompokkan per jadwal bayar." />
      <div className="grid grid-cols-2 gap-2">
        <Angka label="Belum lunas" nilai={rupiah(terbuka.reduce((s, t) => s + t.total, 0))} />
        <Angka label="Terlambat" nilai={String(terbuka.filter((t) => t.status === "terlambat").length)} nada={terbuka.some((t) => t.status === "terlambat") ? "buruk" : undefined} />
      </div>
      <DaftarTagihan tagihan={tagihan} peran="umkm" hariIni={hariIni} />
    </Halaman>
  );
}
