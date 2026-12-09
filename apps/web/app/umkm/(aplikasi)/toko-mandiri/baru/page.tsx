import type { Metadata } from "next";
import { FormKontrak } from "@/components/kemitraan/form-kontrak";
import { TautanKembali } from "@/components/kemitraan/rincian-kontrak";
import { wajibPeran } from "@/server/auth/sesi";
import { catatTokoMandiri } from "@/server/kemitraan/actions";
import { aturanReturBawaan, produkAktifUmkm } from "@/server/kemitraan/queries";

export const metadata: Metadata = { title: "Catat toko mandiri · TitipJual" };

export default async function HalamanCatatTokoMandiri() {
  const pengguna = await wajibPeran("umkm");
  const [produk, aturanBawaan] = await Promise.all([produkAktifUmkm(pengguna.id), aturanReturBawaan()]);

  return (
    <main className="mx-auto grid max-w-3xl grid-cols-1 gap-4 px-4 pt-3 lg:px-8 lg:pt-6 lg:pb-10">
      <TautanKembali href="/umkm/toko-mandiri">Toko mandiri</TautanKembali>
      <header>
        <h1 className="text-2xl leading-8 font-bold tracking-[-0.3px]">Catat toko mandiri</h1>
        <p className="mt-1 text-sm leading-5 text-redup">
          Untuk toko langganan yang tidak memakai aplikasi. Kesepakatan langsung berlaku tanpa persetujuan toko; toko
          melihat harganya di nota lewat tautan.
        </p>
      </header>
      <FormKontrak
        aksi={catatTokoMandiri}
        tersembunyi={{}}
        produk={produk.map((p) => ({ ...p, terpilih: produk.length === 1 }))}
        awal={{
          jenisJatuhTempo: "saat_kunjungan",
          jatuhTempoHari: null,
          jatuhTempoTanggal: null,
          aturanRetur: aturanBawaan,
          catatan: "",
        }}
        denganDataToko
        labelKirim="Simpan toko"
      />
    </main>
  );
}
