import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { FormKontrak, type ProdukForm } from "@/components/kemitraan/form-kontrak";
import { TautanKembali } from "@/components/kemitraan/rincian-kontrak";
import { wajibPeran } from "@/server/auth/sesi";
import { usulkanPerubahan } from "@/server/kemitraan/actions";
import { produkAktifUmkm } from "@/server/kemitraan/queries";
import { ambilKemitraanMandiri } from "@/server/toko-mandiri/queries";

export const metadata: Metadata = { title: "Ubah kesepakatan · TitipJual" };

// Kesepakatan toko mandiri berubah langsung (versi baru tanpa persetujuan toko).
export default async function HalamanUbahKesepakatan({ params }: { params: Promise<{ id: string }> }) {
  const pengguna = await wajibPeran("umkm");
  const { id } = await params;
  const k = await ambilKemitraanMandiri(id);
  if (!k) notFound();
  if (k.status !== "aktif" || !k.berlaku) redirect(`/umkm/toko-mandiri/${id}`);

  const produkAktif = await produkAktifUmkm(pengguna.id);
  const harga = new Map(k.berlaku.item.map((i) => [i.produkId, i] as const));
  const produk: ProdukForm[] = produkAktif.map((p) => {
    const lama = harga.get(p.id);
    return {
      id: p.id,
      nama: p.nama,
      kategori: p.kategori,
      hargaJual: lama?.hargaJual ?? p.hargaJual,
      hargaSetor: lama?.hargaSetor ?? p.hargaSetor,
      terpilih: Boolean(lama),
      hargaSetorBerlaku: lama?.hargaSetor,
    };
  });

  return (
    <main className="mx-auto grid max-w-3xl grid-cols-1 gap-4 px-4 pt-3 lg:px-8 lg:pt-6 lg:pb-10">
      <TautanKembali href={`/umkm/toko-mandiri/${id}`}>Kembali ke {k.toko.nama}</TautanKembali>
      <header>
        <h1 className="text-2xl leading-8 font-bold tracking-[-0.3px]">Ubah kesepakatan</h1>
        <p className="mt-1 text-sm leading-5 text-redup">
          Menjadi versi {(k.versi.at(-1)?.versi ?? 0) + 1} dan langsung berlaku untuk pengantaran berikutnya. Barang yang
          sudah di rak tetap memakai harga versi {k.berlaku.versi}.
        </p>
      </header>
      <FormKontrak
        aksi={usulkanPerubahan}
        tersembunyi={{ kemitraanId: k.id }}
        produk={produk}
        awal={{
          jenisJatuhTempo: k.berlaku.jenisJatuhTempo,
          jatuhTempoHari: k.berlaku.jatuhTempoHari,
          jatuhTempoTanggal: k.berlaku.jatuhTempoTanggal,
          aturanRetur: k.berlaku.aturanRetur,
          catatan: k.berlaku.catatan ?? "",
        }}
        labelKirim="Simpan kesepakatan"
      />
    </main>
  );
}
