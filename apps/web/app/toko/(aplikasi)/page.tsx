import Link from "next/link";
import { Ikon } from "@/components/ui/ikon";
import { wajibPeran } from "@/server/auth/sesi";

// Penanda beranda toko. Isi beranda (agenda, peringatan) dikerjakan fitur Beranda.
export default async function BerandaToko() {
  const pengguna = await wajibPeran("toko");

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 lg:px-8">
      <h1 className="text-2xl font-bold">Halo, {pengguna.nama}</h1>
      <p className="mt-2 text-redup">Beranda toko sedang dibangun.</p>
      {/* Tautan sementara sampai navigasi aplikasi (jalur tampilan) tersedia. */}
      <Link
        href="/toko/pengajuan"
        className="mt-6 flex max-w-md items-center gap-3 rounded-2xl bg-white p-4 shadow-halus transition-shadow hover:shadow-sedang"
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-aksen-lembut text-aksen-tua">
          <Ikon nama="dokumen" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-bold">Pengajuan titip</span>
          <span className="block text-[13px] text-redup">Jawab pengajuan UMKM dan kelola kontrak.</span>
        </span>
        <Ikon nama="chevronKanan" ukuran={18} className="text-redup" />
      </Link>
      <Link
        href="/toko/profil"
        className="mt-3 flex max-w-md items-center gap-3 rounded-2xl bg-white p-4 shadow-halus transition-shadow hover:shadow-sedang"
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-aksen-lembut text-aksen-tua">
          <Ikon nama="toko" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-bold">Profil menerima titipan</span>
          <span className="block text-[13px] text-redup">Saklar titipan, kategori, jam buka, aturan retur.</span>
        </span>
        <Ikon nama="chevronKanan" ukuran={18} className="text-redup" />
      </Link>
    </main>
  );
}
