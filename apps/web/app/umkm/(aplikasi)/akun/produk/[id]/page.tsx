import Link from "next/link";
import { notFound } from "next/navigation";
import { GaleriProduk } from "@/components/alur/galeri-toko";
import { FormProduk } from "@/components/produk/form-produk";
import { daftarProdukSaya } from "@/server/produk/queries";
import { buatKlienServer } from "@/server/supabase/server";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Ubah produk · TitipJual" };

export default async function UbahProduk({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const produk = (await daftarProdukSaya()).find((p) => p.id === id);
  if (!produk) notFound();
  const db = await buatKlienServer();
  const galeri = (produk.foto_paths ?? []).map((jalur) => ({ jalur, url: db.storage.from("produk").getPublicUrl(jalur).data.publicUrl }));
  return (
    <main className="mx-auto grid max-w-xl gap-4 px-4 py-6">
      <Link href="/umkm/akun/produk" className="text-sm text-aksen-tua">← Produk saya</Link>
      <h1 className="text-2xl font-bold">Ubah {produk.nama}</h1>
      <FormProduk produk={produk} />
      <GaleriProduk produkId={produk.id} nama={produk.nama} foto={galeri} />
    </main>
  );
}
