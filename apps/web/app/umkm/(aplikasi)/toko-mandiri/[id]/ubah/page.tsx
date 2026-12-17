import { redirect } from "next/navigation";

// Toko mandiri tidak lagi memakai kontrak, jadi tidak ada perubahan kesepakatan.
export default async function Alihkan({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/umkm/kemitraan/${encodeURIComponent(id)}`);
}
