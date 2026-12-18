import { Halaman, JudulHalaman, TabTautan } from "@/components/alur/bersama";
import { FilterTanggal } from "@/components/alur/filter-tanggal";
import { rentangKustom } from "@/lib/laporan/akuntansi";
import { hariIniWib } from "@/server/alur/umum";
import { RiwayatBiaya, RiwayatKunjungan, RiwayatPembayaran, RiwayatPengantaran } from "@/components/alur/riwayat";
import { riwayatBiaya, riwayatKunjungan, riwayatPembayaran, riwayatPengantaran } from "@/server/alur/queries";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Riwayat · TitipJual" };

const TAB = [
  { nilai: "pengantaran", label: "Pengantaran" },
  { nilai: "penjualan", label: "Penjualan" },
  { nilai: "pembayaran", label: "Pembayaran" },
  { nilai: "biaya", label: "Biaya" },
];

export default async function RiwayatUmkm({ searchParams }: { searchParams: Promise<{ tab?: string; dari?: string; sampai?: string }> }) {
  const { tab, dari, sampai } = await searchParams;
  const hariIni = hariIniWib();
  const k = rentangKustom(dari, sampai, hariIni);
  const r = k ? { dari: k.awal, sampai: k.akhir } : {};
  const aktif = TAB.some((t) => t.nilai === tab) ? tab! : "penjualan";
  return (
    <Halaman>
      <JudulHalaman judul="Riwayat" />
      <TabTautan tab={TAB} aktif={aktif} dasar="/umkm/riwayat" kueri={r.dari ? `&dari=${r.dari}&sampai=${r.sampai}` : ""} />
      <FilterTanggal dasar="/umkm/riwayat" hariIni={hariIni} dari={r.dari} sampai={r.sampai} tersembunyi={{ tab: aktif }} />
      {aktif === "pengantaran" && <RiwayatPengantaran data={await riwayatPengantaran("umkm", r)} />}
      {aktif === "penjualan" && <RiwayatKunjungan data={await riwayatKunjungan("umkm", r)} peran="umkm" />}
      {aktif === "pembayaran" && <RiwayatPembayaran data={await riwayatPembayaran("umkm", r)} peran="umkm" />}
      {aktif === "biaya" && <RiwayatBiaya data={await riwayatBiaya(r)} />}
    </Halaman>
  );
}
