import { redirect } from "next/navigation";

// Alur v2: daftar kunjungan ada di Riwayat (tab Penjualan), tagihan di menu Tagihan.
export default function Alihkan() {
  redirect("/umkm/riwayat?tab=penjualan");
}
