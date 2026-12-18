import { redirect } from "next/navigation";

// Alur v2: tidak ada usulan perubahan kontrak. Toko mengubah komisi dan kategori di /toko/profil.
export default async function Alihkan({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/toko/pengajuan/${encodeURIComponent(id)}`);
}
