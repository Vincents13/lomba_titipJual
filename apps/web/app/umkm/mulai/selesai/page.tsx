import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { BilahAksi, IsiLangkah, KerangkaLangkah } from "@/components/ui/kerangka";
import { wajibPeran } from "@/server/auth/sesi";
import { ambilLabelMerintis, ambilProfilUmkm } from "@/server/profil/queries";

export const metadata: Metadata = { title: "Selamat datang · TitipJual" };

const formatTanggal = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

// Frame 06 prototipe. Kartu label hanya tampil bila label Sedang Merintis sudah diberikan
// (pemberian label diurus fitur Label; halaman ini hanya membacanya).
export default async function HalamanSelesaiUmkm() {
  const pengguna = await wajibPeran("umkm");
  const profil = await ambilProfilUmkm(pengguna.id);
  if (!profil) redirect("/umkm/mulai");

  const label = await ambilLabelMerintis(pengguna.id);
  const berlakuSampai = label?.berlakuSampai ?? null;


  return (
    <KerangkaLangkah
      judul="Profil siap"
      daftarLangkah={["Buat akun", "Pilih peran", "Profil usaha", "Produk pertama"]}
      langkahAktif={4}
      keterangan="Semua langkah selesai."
    >
      <IsiLangkah>
        <div>
          <p className="text-[13px] font-bold text-aksen-tua">Profil siap digunakan</p>
          <h1 className="mt-1 text-2xl leading-[30px] font-bold tracking-[-0.3px]">Selamat datang, {pengguna.nama}</h1>
          <p className="mt-1.5 text-base leading-6 text-redup">
            Sekarang waktunya menemukan toko pertama untuk produkmu.
          </p>
        </div>

        {label && berlakuSampai && (
          <section className="rounded-2xl bg-white p-5 text-center shadow-halus" aria-labelledby="judul-label">
            <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-aksen-lembut text-aksen-tua">
              <Ikon nama="lencana" ukuran={28} />
            </span>
            <p className="mt-4 text-[13px] font-bold text-aksen-tua">Label profil</p>
            <h2 id="judul-label" className="mt-1 text-xl leading-[26px] font-bold">
              Kamu mendapat label Sedang Merintis
            </h2>
            <p className="mt-4 text-sm text-redup">
              Usahamu memenuhi syarat sebagai UMKM yang baru mulai. Toko yang ingin mendukung usaha kecil bisa menemukanmu lewat label ini.{" "}
              <Link href="/bantuan?topik=label-merintis#label-merintis" className="font-semibold text-aksen-tua underline underline-offset-2">Lihat syarat lengkapnya</Link>
            </p>
            <p className="mt-3 rounded-xl bg-aksen-lembut px-3 py-2.5 text-[13px] font-semibold text-aksen-lembut-teks">
              Berlaku sampai {formatTanggal.format(berlakuSampai)}
            </p>
          </section>
        )}
      </IsiLangkah>

      <BilahAksi>
        <Link href="/umkm" className={kelasTombol("utama", true)}>
          <Ikon nama="panahKanan" />
          Ke beranda
        </Link>
      </BilahAksi>
    </KerangkaLangkah>
  );
}
