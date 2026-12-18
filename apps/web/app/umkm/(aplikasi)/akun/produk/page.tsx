import Link from "next/link";
import { daftarProdukSaya } from "@/server/produk/queries";
import { Kartu } from "@/components/ui/kartu";
import { KeadaanKosong } from "@/components/ui/keadaan-kosong";
import { Ikon } from "@/components/ui/ikon";
import { kelasTombol } from "@/components/ui/gaya";
import { rupiah } from "@/lib/format/angka";
import { LABEL_KATEGORI_PRODUK } from "@/lib/profil/pilihan";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Produk saya · TitipJual" };
export default async function ProdukPage() {
  const produk = await daftarProdukSaya();
  const tambah = <Link className={kelasTombol("utama", true)} href="/umkm/akun/produk/tambah"><Ikon nama="tambah"/>Tambah produk</Link>;
  return <main className="mx-auto grid max-w-5xl gap-4 px-4 py-6 lg:px-8">
    <Link href="/umkm/akun" className="text-sm font-semibold text-aksen-tua lg:hidden">← Akun saya</Link>
    <header><p className="text-sm text-redup">{produk.filter(p=>p.aktif).length} produk aktif</p><h1 className="text-2xl font-bold">Produk saya</h1></header>
    {produk.length === 0 ? <KeadaanKosong ikon="paket" judul="Belum ada produk" deskripsi="Tambahkan produk untuk mulai mencari toko." aksi={tambah}/> : <>
      <div className="grid gap-3 xl:grid-cols-2">{produk.map(p => <Link key={p.id} href={`/umkm/akun/produk/${p.id}`}><Kartu className="flex items-center gap-3 hover:ring-1 hover:ring-aksen">
        {p.fotoUrl ? <img src={p.fotoUrl} alt={p.nama} className="size-20 shrink-0 rounded-xl object-cover"/> : <span className="grid size-20 shrink-0 place-items-center rounded-xl bg-krem text-redup"><Ikon nama="kamera"/></span>}
        <div className="min-w-0 flex-1"><h2 className="break-words font-bold">{p.nama}</h2><p className="font-semibold">{rupiah(p.harga_jual)}</p><p className="text-xs text-redup">Setor {rupiah(p.harga_setor_standar)} · tahan {p.masa_simpan_hari} hari</p><p className="text-xs text-redup">Modal {p.modal === null ? "belum diisi" : rupiah(p.modal)} · {LABEL_KATEGORI_PRODUK[p.kategori]}</p><p className="text-xs text-aksen-tua">{[p.no_pirt && "PIRT", p.sertifikat_halal && "Halal", !p.aktif && "Nonaktif"].filter(Boolean).join(" · ")}</p></div><Ikon nama="chevronKanan" className="shrink-0"/>
      </Kartu></Link>)}</div>{tambah}
    </>}
  </main>;
}
