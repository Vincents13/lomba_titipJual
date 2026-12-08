import { notFound } from "next/navigation";
import { PilihLokasi } from "@/components/ui/pilih-lokasi";

export default function HalamanPetaUji() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <main className="mx-auto grid max-w-2xl gap-4 p-4 sm:p-8"><h1 className="text-2xl font-bold">Uji pemilih lokasi</h1><p className="text-sm text-redup">Halaman pengujian lokal. Tidak menyimpan data ke database.</p><PilihLokasi judul="Lokasi contoh" keterangan="Coba GPS, klik peta, geser pin, atau masukkan koordinat." /></main>;
}
