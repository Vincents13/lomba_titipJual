import { redirect } from "next/navigation";
import { adalahUuid } from "@/lib/kemitraan/skema";
import { ambilAjakan } from "@/server/kemitraan/ajakan";

// Alur v2: tanpa pengajuan kontrak. Titipan pertama (juga dari ajakan toko) lewat Form titip.
export default async function Alihkan({ searchParams }: { searchParams: Promise<{ toko?: string; ajakan?: string }> }) {
  const { toko, ajakan } = await searchParams;
  if (adalahUuid(ajakan)) {
    const a = await ambilAjakan(ajakan);
    // Ajakan yang masih menunggu: ke Beranda dulu supaya UMKM memilih terima atau tolak.
    if (a?.status === "menunggu") redirect(`/umkm#ajakan-${a.id}`);
    if (a) redirect(`/umkm/titip/${a.tokoId}`);
  }
  redirect(adalahUuid(toko) ? `/umkm/titip/${toko}` : "/umkm/cari");
}
