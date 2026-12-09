import Link from "next/link";
import { dataCari, type FilterCari } from "@/server/cari/queries";
import { FilterPencarian } from "@/components/cari/filter-cari";
import { HasilCari } from "@/components/cari/hasil-cari";
import { kelasTombol } from "@/components/ui/gaya";

export default async function CariTokoPage({ searchParams }: { searchParams: Promise<Record<string,string|string[]|undefined>> }) {
  const params = await searchParams;
  const ambil = (k: string) => typeof params[k] === "string" ? params[k] : undefined;
  const filter: FilterCari = { produk: ambil("produk"), radius: ambil("radius"), jenis: ambil("jenis"), jadwal: ambil("jadwal"), pengunjung: ambil("pengunjung"), urut: ambil("urut") };
  const { produk, pilihan, radius, pusat, toko, pengunjung } = await dataCari(filter);
  return <main className="mx-auto grid max-w-6xl gap-4 px-4 py-6 lg:px-8">
    <header><p className="text-sm text-redup">{pilihan ? `Untuk ${pilihan.nama} · masa simpan ${pilihan.masa_simpan_hari} hari` : "Temukan mitra usaha"}</p><h1 className="text-2xl font-bold">Cari toko</h1></header>
    {!pilihan ? <div className="rounded-2xl bg-white p-6 text-center"><h2 className="font-bold">Tambahkan produk terlebih dahulu</h2><p className="my-3 text-sm text-redup">Masa simpan produk membantu menentukan radius awal.</p><Link href="/umkm/akun/produk/tambah" className={kelasTombol()}>Tambah produk</Link></div> : !pusat ? <div className="rounded-2xl bg-white p-6"><h2 className="font-bold">Lokasi usaha belum tersedia</h2><p className="mt-2 text-sm text-redup">Pencarian memerlukan pin lokasi usaha. Fitur ubah profil lokasi belum terintegrasi; untuk pengujian gunakan akun yang telah menyimpan pin saat onboarding.</p></div> : <><FilterPencarian key={JSON.stringify(filter)} produk={produk.map(p=>({id:p.id,nama:p.nama,masa_simpan_hari:p.masa_simpan_hari}))} pilihan={pilihan.id} radius={radius} filter={filter} pengunjung={pengunjung}/><HasilCari toko={toko} pusat={pusat} radius={radius} produk={{id:pilihan.id,kategori:pilihan.kategori,harga_setor_standar:pilihan.harga_setor_standar,modal:pilihan.modal}}/></>}
  </main>;
}
