import Link from "next/link";
import { FormProduk } from "@/components/produk/form-produk";
import { wajibPeran } from "@/server/auth/sesi";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Tambah produk · TitipJual" };
export default async function TambahProduk() {
  await wajibPeran("umkm");
  return <main className="mx-auto grid max-w-xl gap-4 px-4 py-6"><Link href="/umkm/akun/produk" className="text-sm text-aksen-tua">← Produk saya</Link><h1 className="text-2xl font-bold">Tambah produk</h1><FormProduk/></main>;
}
