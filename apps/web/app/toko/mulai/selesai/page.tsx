import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { BilahAksi, IsiLangkah, KerangkaLangkah } from "@/components/ui/kerangka";
import { wajibPeran } from "@/server/auth/sesi";
import { ambilProfilToko } from "@/server/profil/queries";

export const metadata: Metadata = { title: "Toko siap · TitipJual" };

export default async function HalamanSelesaiToko() {
  const pengguna = await wajibPeran("toko");
  const profil = await ambilProfilToko(pengguna.id);
  if (!profil) redirect("/toko/mulai");

  return (
    <KerangkaLangkah
      judul="Toko siap"
      daftarLangkah={["Buat akun", "Pilih peran", "Profil toko"]}
      langkahAktif={3}
      keterangan="Semua langkah selesai."
    >
      <IsiLangkah>
        <div>
          <p className="text-[13px] font-bold text-aksen-tua">Toko siap menerima titipan</p>
          <h1 className="mt-1 text-2xl leading-[30px] font-bold tracking-[-0.3px]">Selamat datang, {pengguna.nama}</h1>
          <p className="mt-1.5 text-base leading-6 text-redup">
            {profil.nama} sekarang bisa ditemukan UMKM di sekitarmu. Pengajuan titip akan muncul di beranda.
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-halus">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-aksen-lembut text-aksen-tua">
            <Ikon nama="toko" ukuran={24} />
          </span>
          <span className="min-w-0">
            <span className="block truncate font-semibold">{profil.nama}</span>
            <span className="block truncate text-[13px] text-redup">
              {[profil.kelurahan, profil.kota].filter(Boolean).join(", ")}
            </span>
          </span>
        </div>
      </IsiLangkah>

      <BilahAksi>
        <Link href="/toko" className={kelasTombol("utama", true)}>
          <Ikon nama="panahKanan" />
          Ke beranda
        </Link>
      </BilahAksi>
    </KerangkaLangkah>
  );
}
