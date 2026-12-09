import Link from "next/link";
import { Ikon } from "@/components/ui/ikon";
import { wajibPeran } from "@/server/auth/sesi";

// Penanda beranda UMKM. Isi beranda (agenda, peringatan) dikerjakan fitur Beranda.
export default async function BerandaUmkm() {
  const pengguna = await wajibPeran("umkm");

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 lg:px-8">
      <h1 className="text-2xl font-bold">Halo, {pengguna.nama}</h1>
      <p className="mt-2 text-redup">Beranda UMKM sedang dibangun.</p>
      {/* Tautan sementara sampai navigasi aplikasi (jalur tampilan) tersedia. */}
      <Link
        href="/umkm/kemitraan"
        className="mt-6 flex max-w-md items-center gap-3 rounded-2xl bg-white p-4 shadow-halus transition-shadow hover:shadow-sedang"
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-aksen-lembut text-aksen-tua">
          <Ikon nama="dokumen" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-bold">Kemitraan</span>
          <span className="block text-[13px] text-redup">Ajukan titip ke toko dan kelola kontrak.</span>
        </span>
        <Ikon nama="chevronKanan" ukuran={18} className="text-redup" />
      </Link>
      <Link
        href="/umkm/toko-mandiri"
        className="mt-3 flex max-w-md items-center gap-3 rounded-2xl bg-white p-4 shadow-halus transition-shadow hover:shadow-sedang"
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-aksen-lembut text-aksen-tua">
          <Ikon nama="toko" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-bold">Toko mandiri</span>
          <span className="block text-[13px] text-redup">Catat toko langganan tanpa akun dan kesepakatannya.</span>
        </span>
        <Ikon nama="chevronKanan" ukuran={18} className="text-redup" />
      </Link>
    </main>
  );
}
