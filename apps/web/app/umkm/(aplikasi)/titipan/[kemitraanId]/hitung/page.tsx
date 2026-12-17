import { redirect } from "next/navigation";

// Alur v2: hitung sisa menjadi Kunjungan.
export default async function Alihkan({ params }: { params: Promise<{ kemitraanId: string }> }) {
  const { kemitraanId } = await params;
  redirect(`/umkm/kunjungan/${encodeURIComponent(kemitraanId)}`);
}
