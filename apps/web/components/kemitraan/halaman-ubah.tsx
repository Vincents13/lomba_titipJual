import { redirect } from "next/navigation";
import type { Peran } from "@/lib/auth/peran";
import type { DetailKemitraan, ProdukPilihan } from "@/server/kemitraan/queries";
import { usulkanPerubahan } from "@/server/kemitraan/actions";
import { FormKontrak, type ProdukForm } from "./form-kontrak";
import { TautanKembali } from "./rincian-kontrak";

// Form usul perubahan untuk kedua peran. Isian awal diambil dari usulan yang menunggu,
// atau dari versi yang berlaku bila tidak ada usulan.
export function HalamanUbahKontrak({
  detail,
  pengguna,
  produkAktif,
}: {
  detail: DetailKemitraan;
  pengguna: { id: string; peran: Peran };
  produkAktif: ProdukPilihan[];
}) {
  const dasar = pengguna.peran === "umkm" ? "/umkm/kemitraan" : "/toko/pengajuan";
  if (detail.status !== "diajukan" && detail.status !== "aktif") redirect(`${dasar}/${detail.id}`);

  const acuan = detail.menunggu ?? detail.berlaku ?? detail.versi.at(-1);
  if (!acuan) redirect(`${dasar}/${detail.id}`);

  const hargaAcuan = new Map(acuan.item.map((i) => [i.produkId, i] as const));
  const hargaBerlaku = new Map(detail.berlaku?.item.map((i) => [i.produkId, i] as const) ?? []);
  const produk: ProdukForm[] = produkAktif.map((p) => {
    const dariAcuan = hargaAcuan.get(p.id);
    return {
      id: p.id,
      nama: p.nama,
      kategori: p.kategori,
      hargaJual: dariAcuan?.hargaJual ?? p.hargaJual,
      hargaSetor: dariAcuan?.hargaSetor ?? p.hargaSetor,
      terpilih: Boolean(dariAcuan),
      hargaSetorBerlaku: hargaBerlaku.get(p.id)?.hargaSetor,
    };
  });

  const namaLawan = pengguna.peran === "umkm" ? (detail.toko?.nama ?? "toko") : detail.umkm.namaUsaha;

  return (
    <main className="mx-auto grid max-w-3xl grid-cols-1 gap-4 px-4 pt-3 lg:px-8 lg:pt-6 lg:pb-10">
      <TautanKembali href={`${dasar}/${detail.id}`}>Kembali ke kontrak</TautanKembali>
      <header>
        <h1 className="text-2xl leading-8 font-bold tracking-[-0.3px]">Usulkan perubahan</h1>
        <p className="mt-1 text-sm leading-5 text-redup">
          Perubahan menjadi kontrak versi {(detail.versi.at(-1)?.versi ?? 0) + 1} dan berlaku setelah {namaLawan}{" "}
          menyetujuinya.
          {detail.berlaku && ` Sampai saat itu versi ${detail.berlaku.versi} tetap berlaku.`}
        </p>
      </header>
      <FormKontrak
        aksi={usulkanPerubahan}
        tersembunyi={{ kemitraanId: detail.id }}
        produk={produk}
        awal={{
          jenisJatuhTempo: acuan.jenisJatuhTempo,
          jatuhTempoHari: acuan.jatuhTempoHari,
          jatuhTempoTanggal: acuan.jatuhTempoTanggal,
          aturanRetur: acuan.aturanRetur,
          catatan: acuan.catatan ?? "",
        }}
        kategoriDiterima={detail.toko?.kategoriDiterima}
        labelKirim="Kirim usulan"
        untuk={pengguna.peran === "toko" ? "toko" : "umkm"}
        keteranganKirim={`untuk ${namaLawan}`}
      />
    </main>
  );
}
