import type { Metadata } from "next";
import Link from "next/link";
import { DaftarKemitraan } from "@/components/kemitraan/daftar-kemitraan";
import { TautanKembali } from "@/components/kemitraan/rincian-kontrak";
import { Ikon } from "@/components/ui/ikon";
import { kelasTombol } from "@/components/ui/gaya";
import { wajibPeran } from "@/server/auth/sesi";
import { daftarKemitraanSaya } from "@/server/kemitraan/queries";

export const metadata: Metadata = { title: "Kemitraan · TitipJual" };

export default async function HalamanKemitraanUmkm() {
  const pengguna = await wajibPeran("umkm");
  const daftar = await daftarKemitraanSaya(pengguna);

  return (
    <main className="mx-auto grid max-w-5xl gap-4 px-4 pt-3 pb-24 lg:px-8 lg:pt-6 lg:pb-10">
      <TautanKembali href="/umkm">Beranda</TautanKembali>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl leading-8 font-bold tracking-[-0.3px]">Kemitraan</h1>
          <p className="mt-1 text-sm text-redup">Pengajuan titip dan kontrak dengan toko.</p>
        </div>
        <Link href="/umkm/kemitraan/ajukan" className={kelasTombol("utama", false, "hidden lg:inline-flex")}>
          <Ikon nama="plus" />
          Ajukan titip
        </Link>
      </header>

      <DaftarKemitraan
        daftar={daftar}
        dasar="/umkm/kemitraan"
        kosong={
          <div className="grid justify-items-center gap-2 rounded-2xl bg-white px-6 py-10 text-center shadow-halus">
            <span className="grid size-12 place-items-center rounded-2xl bg-aksen-lembut text-aksen-tua">
              <Ikon nama="toko" />
            </span>
            <p className="text-base font-bold">Belum ada kemitraan</p>
            <p className="max-w-sm text-sm text-redup">
              Ajukan titip ke toko, sepakati harga setor per produk, lalu mulai antar barang.
            </p>
          </div>
        }
      />

      {/* HP: tombol utama di bawah layar, mudah dijangkau jempol. */}
      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-garis bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
        <Link href="/umkm/kemitraan/ajukan" className={kelasTombol("utama", true)}>
          <Ikon nama="plus" />
          Ajukan titip
        </Link>
      </div>
    </main>
  );
}
