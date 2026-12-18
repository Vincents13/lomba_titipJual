import { Halaman, JudulHalaman, TabTautan } from "@/components/alur/bersama";
import { FilterTanggal } from "@/components/alur/filter-tanggal";
import { rentangKustom } from "@/lib/laporan/akuntansi";
import { hariIniWib } from "@/server/alur/umum";
import { RiwayatKunjungan, RiwayatPembayaran, RiwayatPengantaran } from "@/components/alur/riwayat";
import { riwayatKunjungan, riwayatPembayaran, riwayatPengantaran } from "@/server/alur/queries";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Riwayat · TitipJual" };

const TAB = [
  { nilai: "titipan", label: "Titipan masuk" },
  { nilai: "kunjungan", label: "Kunjungan" },
  { nilai: "pembayaran", label: "Pembayaran" },
];

export default async function RiwayatToko({ searchParams }: { searchParams: Promise<{ tab?: string; dari?: string; sampai?: string }> }) {
  const { tab, dari, sampai } = await searchParams;
  const hariIni = hariIniWib();
  const k = rentangKustom(dari, sampai, hariIni);
  const r = k ? { dari: k.awal, sampai: k.akhir } : {};
  const aktif = TAB.some((t) => t.nilai === tab) ? tab! : "kunjungan";
  return (
    <Halaman>
      <JudulHalaman judul="Riwayat" />
      <TabTautan tab={TAB} aktif={aktif} dasar="/toko/riwayat" kueri={r.dari ? `&dari=${r.dari}&sampai=${r.sampai}` : ""} />
      <FilterTanggal dasar="/toko/riwayat" hariIni={hariIni} dari={r.dari} sampai={r.sampai} tersembunyi={{ tab: aktif }} />
      {aktif === "titipan" && <RiwayatPengantaran data={await riwayatPengantaran("toko", r)} />}
      {aktif === "kunjungan" && <RiwayatKunjungan data={await riwayatKunjungan("toko", r)} peran="toko" />}
      {aktif === "pembayaran" && <RiwayatPembayaran data={await riwayatPembayaran("toko", r)} peran="toko" />}
    </Halaman>
  );
}
