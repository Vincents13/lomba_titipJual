import { Angka, Halaman, JudulHalaman } from "@/components/alur/bersama";
import { DaftarTagihan } from "@/components/alur/tagihan";
import { rupiah } from "@/lib/format/angka";
import { daftarTagihan } from "@/server/alur/queries";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Tagihan · TitipJual" };

export default async function TagihanToko() {
  const { tagihan, hariIni } = await daftarTagihan("toko");
  const terbuka = tagihan.filter((t) => t.status !== "lunas" && t.status !== "dibayar_menurut_toko");
  return (
    <Halaman>
      <JudulHalaman judul="Tagihan" sub="Uang hasil titipan yang harus kamu setor ke UMKM." />
      <div className="grid grid-cols-2 gap-2">
        <Angka label="Harus dibayar" nilai={rupiah(terbuka.reduce((s, t) => s + t.total, 0))} />
        <Angka label="Terlambat" nilai={String(terbuka.filter((t) => t.status === "terlambat").length)} nada={terbuka.some((t) => t.status === "terlambat") ? "buruk" : undefined} />
      </div>
      <DaftarTagihan tagihan={tagihan} peran="toko" hariIni={hariIni} />
    </Halaman>
  );
}
