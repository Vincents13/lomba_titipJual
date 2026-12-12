import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FormKlaim } from "@/components/nota/form-klaim";
import { KerangkaTautan, TautanTidakBerlaku } from "@/components/nota/kerangka-tautan";
import { Kartu } from "@/components/ui/kartu";
import { kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { Pesan } from "@/components/ui/pesan";
import { ambilPengguna } from "@/server/auth/sesi";
import { ambilProfilToko } from "@/server/profil/queries";
import { diklaimOleh, lihatTautan } from "@/server/tautan/queries";

type Props = {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ berhasil?: string | string[] }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params;
  const nota = await lihatTautan(token);
  return {
    title: nota ? `Klaim profil ${nota.namaToko} · TitipJual` : "Tautan tidak berlaku · TitipJual",
    robots: { index: false, follow: false },
  };
}

// Klaim profil toko mandiri lewat tautan nota. Klaim hanya dicatat (toko_mandiri.diklaim_toko_id)
// dan UMKM diberi tahu; kemitraan dan nota lama tetap sebagai toko mandiri (keputusan 12 Des).
export default async function HalamanKlaimToko({ params, searchParams }: Props) {
  const [{ token }, { berhasil }] = await Promise.all([params, searchParams]);
  const nota = await lihatTautan(token);
  if (!nota) {
    return (
      <KerangkaTautan>
        <TautanTidakBerlaku />
      </KerangkaTautan>
    );
  }
  if (nota.tokoTerdaftar || !nota.tokoMandiriId) redirect(`/n/${token}`);

  const halamanIni = `/n/${token}/klaim`;
  const pengguna = await ambilPengguna();
  const punyaProfilToko = pengguna?.peran === "toko" ? (await ambilProfilToko(pengguna.id)) !== null : false;
  // Dibandingkan di server; id toko pengklaim tidak dikirim ke browser.
  const klaimSaya = pengguna && nota.sudahDiklaim ? await diklaimOleh(nota.tokoMandiriId, pengguna.id) : false;

  let tindakan: ReactNode;
  if (klaimSaya) {
    tindakan = (
      <div className="grid gap-3">
        <Pesan jenis="sukses">
          {berhasil === "1"
            ? `Profil diklaim. ${nota.namaUmkm} sudah diberi tahu.`
            : "Profil ini sudah kamu klaim."}
        </Pesan>
        <Link href="/toko" className={kelasTombol("utama", true)}>
          <Ikon nama="beranda" />
          Buka beranda toko
        </Link>
      </div>
    );
  } else if (nota.sudahDiklaim) {
    tindakan = <Pesan jenis="info">Profil toko ini sudah diklaim.</Pesan>;
  } else if (!pengguna) {
    tindakan = (
      <div className="grid gap-3">
        <Link href={`/masuk?lanjut=${halamanIni}`} className={kelasTombol("utama", true)}>
          <Ikon nama="akun" />
          Masuk sebagai toko
        </Link>
        <Link href="/daftar" className={kelasTombol("garis", true)}>
          Daftar akun toko
        </Link>
        <p className="text-[13px] leading-[18px] text-redup">
          Setelah akun dan profil toko selesai, buka lagi tautan ini lalu tekan Klaim profil.
        </p>
      </div>
    );
  } else if (pengguna.peran !== "toko") {
    tindakan = <Pesan jenis="info">Masuk dengan akun toko untuk mengklaim profil ini.</Pesan>;
  } else if (!punyaProfilToko) {
    tindakan = (
      <Pesan jenis="info">
        Lengkapi profil toko dulu.{" "}
        <Link href="/toko/mulai" className="font-bold underline">
          Isi profil toko
        </Link>
      </Pesan>
    );
  } else {
    tindakan = <FormKlaim token={token} />;
  }

  return (
    <KerangkaTautan>
      <header>
        <p className="text-[13px] font-bold text-aksen-tua">Klaim profil</p>
        <h1 className="mt-0.5 text-2xl leading-8 font-bold tracking-[-0.3px]">{nota.namaToko}</h1>
      </header>

      <Kartu className="grid gap-3 lg:p-5">
        <p className="text-sm">
          Dengan akun toko, kamu bisa menerima titipan dari UMKM lain, melihat setoran, dan membangun reputasi
          setor tepat waktu.
        </p>
        <Pesan jenis="info">Nota dengan {nota.namaUmkm} tetap kamu tanggapi lewat tautan WA seperti biasa.</Pesan>
      </Kartu>

      {tindakan}
    </KerangkaTautan>
  );
}
