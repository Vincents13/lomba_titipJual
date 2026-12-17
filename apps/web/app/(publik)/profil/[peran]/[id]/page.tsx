import { notFound, redirect } from "next/navigation";

// Alur v2: profil publik pindah ke katalog /jelajah (tautan lama tetap berfungsi).
export default async function Alihkan({ params, searchParams }: {
  params: Promise<{ peran: string; id: string }>;
  searchParams: Promise<{ lapor?: string }>;
}) {
  const [{ peran, id }, { lapor }] = await Promise.all([params, searchParams]);
  if (peran !== "umkm" && peran !== "toko") notFound();
  redirect(`/jelajah/${peran}/${encodeURIComponent(id)}${lapor === "1" ? "?lapor=1" : ""}`);
}
