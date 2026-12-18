import type { Metadata } from "next";
import { LaporanCetak } from "@/components/alur/laporan-cetak";
import { bacaRentangLaporan } from "@/lib/laporan/akuntansi";
import { wajibPeran } from "@/server/auth/sesi";
import { laporanSaya } from "@/server/alur/queries";
import { hariIniWib } from "@/server/alur/umum";
import { buatKlienServer } from "@/server/supabase/server";

export const metadata: Metadata = { title: "Laporan (cetak) · TitipJual", robots: { index: false } };

// Di luar grup (aplikasi) supaya tidak ada navigasi aplikasi di hasil cetak.
export default async function CetakLaporan({ searchParams }: { searchParams: Promise<{ periode?: string; dari?: string; sampai?: string }> }) {
  const pengguna = await wajibPeran("umkm");
  const sp = await searchParams;
  const db = await buatKlienServer();
  const [data, { data: usaha }] = await Promise.all([
    laporanSaya("umkm", bacaRentangLaporan(sp, hariIniWib())),
    db.from("umkm").select("nama:nama_usaha").eq("id", pengguna.id).maybeSingle(),
  ]);
  return <LaporanCetak data={data} namaUsaha={usaha?.nama ?? pengguna.nama} namaPemilik={pengguna.nama} />;
}
