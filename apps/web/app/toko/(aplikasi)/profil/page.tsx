import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TautanKembali } from "@/components/kemitraan/rincian-kontrak";
import { Ikon } from "@/components/ui/ikon";
import { LABEL_JENIS_TOKO, type JenisToko } from "@/lib/profil/pilihan";
import { wajibPeran } from "@/server/auth/sesi";
import { ambilProfilTitipan } from "@/server/profil/queries";
import { FormProfilTitipan } from "./form-profil-titipan";
import { SaklarTitipan } from "./saklar-titipan";

export const metadata: Metadata = { title: "Profil toko · TitipJual" };

// Profil menerima titipan. Identitas, alamat, pin, dan foto diubah lewat form profil awal.
export default async function HalamanProfilToko() {
  const pengguna = await wajibPeran("toko");
  const profil = await ambilProfilTitipan(pengguna.id);
  if (!profil) notFound();

  return (
    <main className="mx-auto grid max-w-3xl grid-cols-1 gap-4 px-4 pt-3 lg:px-8 lg:pt-6 lg:pb-10">
      <TautanKembali href="/toko">Beranda</TautanKembali>
      <header className="grid gap-1">
        <h1 className="text-2xl leading-8 font-bold tracking-[-0.3px]">Profil menerima titipan</h1>
        <p className="text-sm text-redup">Yang dilihat UMKM saat mencari toko dan mengajukan titip.</p>
      </header>

      <SaklarTitipan nyala={profil.menerimaTitipan} />

      <Link
        href="/toko/mulai"
        className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-halus transition-shadow hover:shadow-sedang"
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-aksen-lembut text-aksen-tua">
          <Ikon nama="toko" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-bold">{profil.nama}</span>
          <span className="block truncate text-[13px] text-redup">
            {[LABEL_JENIS_TOKO[profil.jenis as JenisToko], profil.alamat, profil.kelurahan, profil.kota]
              .filter(Boolean)
              .join(" · ")}
          </span>
          <span className="mt-0.5 block text-[13px] font-semibold text-aksen-tua">Ubah nama, alamat, pin, dan foto</span>
        </span>
        <Ikon nama="chevronKanan" ukuran={18} className="shrink-0 text-redup" />
      </Link>

      <FormProfilTitipan
        awal={{
          kategori: profil.kategori.join(","),
          kapasitasRak: profil.kapasitasRak,
          komisi: profil.komisi,
          jadwalSetor: profil.jadwalSetor,
          jamBuka: profil.jamBuka,
          jamTutup: profil.jamTutup,
          pengunjung: profil.pengunjung.join(","),
          aturanRetur: profil.aturanRetur,
          deskripsi: profil.deskripsi,
        }}
      />
    </main>
  );
}
