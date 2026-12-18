import type { Metadata } from "next";
import { FormTokoMandiri } from "@/components/kemitraan/form-toko-mandiri";
import { TautanKembali } from "@/components/kemitraan/rincian-kontrak";
import { wajibPeran } from "@/server/auth/sesi";
import { tambahTokoMandiri } from "@/server/kemitraan/actions";

export const metadata: Metadata = { title: "Catat toko mandiri · TitipJual" };

export default async function HalamanCatatTokoMandiri() {
  await wajibPeran("umkm");
  return (
    <main className="mx-auto grid max-w-2xl grid-cols-1 gap-4 px-4 pt-3 pb-10 lg:px-8 lg:pt-6">
      <TautanKembali href="/umkm/toko-mandiri">Toko mandiri</TautanKembali>
      <header>
        <h1 className="text-2xl leading-8 font-bold">Catat toko mandiri</h1>
        <p className="mt-1 text-sm text-redup">Untuk toko langganan yang tidak memakai aplikasi. Tanpa kontrak: setelah disimpan kamu bisa langsung mengantar barang.</p>
      </header>
      <FormTokoMandiri aksi={tambahTokoMandiri} />
    </main>
  );
}
