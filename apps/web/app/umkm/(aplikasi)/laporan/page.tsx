import { Halaman, JudulHalaman } from "@/components/alur/bersama";
import { TampilanLaporan } from "@/components/alur/laporan";
import { bacaRentangLaporan } from "@/lib/laporan/akuntansi";
import { laporanSaya } from "@/server/alur/queries";
import { hariIniWib } from "@/server/alur/umum";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Laporan · TitipJual" };

export default async function Laporan({ searchParams }: { searchParams: Promise<{ periode?: string; dari?: string; sampai?: string }> }) {
  const sp = await searchParams;
  const hariIni = hariIniWib();
  const data = await laporanSaya("umkm", bacaRentangLaporan(sp, hariIni));
  return (
    <Halaman>
      <JudulHalaman judul="Laporan" sub="Untung dari titipan, dihitung dari kunjungan dan pengeluaranmu." />
      <TampilanLaporan data={data} peran="umkm" hariIni={hariIni} />
    </Halaman>
  );
}
