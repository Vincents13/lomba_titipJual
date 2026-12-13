import type { Metadata } from "next";
import { DaftarKemitraan } from "@/components/kemitraan/daftar-kemitraan";
import { TautanKembali } from "@/components/kemitraan/rincian-kontrak";
import { Ikon } from "@/components/ui/ikon";
import { wajibPeran } from "@/server/auth/sesi";
import { daftarKemitraanSaya } from "@/server/kemitraan/queries";

export const metadata: Metadata = { title: "Pengajuan titip · TitipJual" };

export default async function HalamanPengajuanToko() {
  const pengguna = await wajibPeran("toko");
  const daftar = await daftarKemitraanSaya(pengguna);

  return (
    <main className="mx-auto grid max-w-5xl grid-cols-1 gap-4 px-4 pt-3 pb-10 lg:px-8 lg:pt-6">
      <TautanKembali href="/toko">Beranda</TautanKembali>
      <header>
        <h1 className="text-2xl leading-8 font-bold tracking-[-0.3px]">Pengajuan titip</h1>
        <p className="mt-1 text-sm text-redup">Pengajuan dari UMKM dan kontrak yang sedang berjalan.</p>
      </header>

      <DaftarKemitraan
        daftar={daftar}
        dasar="/toko/pengajuan"
        kosong={
          <div className="grid justify-items-center gap-2 rounded-2xl bg-white px-6 py-10 text-center shadow-halus">
            <span className="grid size-12 place-items-center rounded-2xl bg-aksen-lembut text-aksen-tua">
              <Ikon nama="dokumen" />
            </span>
            <p className="text-base font-bold">Belum ada pengajuan</p>
            <p className="max-w-sm text-sm text-redup">
              Pengajuan dari UMKM muncul di sini. Pastikan saklar menerima titipan di profil toko menyala.
            </p>
          </div>
        }
      />
    </main>
  );
}
