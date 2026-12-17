import { redirect } from "next/navigation";

// Toko mandiri tanpa kontrak: detailnya sama dengan mitra lain di /umkm/kemitraan/[id].
export default async function Alihkan({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/umkm/kemitraan/${encodeURIComponent(id)}`);
}
