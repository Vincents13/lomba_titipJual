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
  const berlakuSampai = label ? new Date(label.mulaiPada.getTime() + 90 * 24 * 60 * 60 * 1000) : null;
  const syarat = [
    { teks: "usaha ≤ 2 tahun", ok: profil.lamaUsaha !== "lebih_2_tahun" },
    { teks: "omzet ≤ Rp25 juta/bulan", ok: profil.rentangOmzet !== "lebih_25_juta" },
    { teks: "kurang dari 5 toko", ok: true },
  ];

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
            <ul className="mt-4 grid gap-2 rounded-xl bg-krem p-4 text-left text-sm font-medium">
              {syarat.map((s) => (
                <li key={s.teks} className="flex items-center gap-2.5">
                  <Ikon
                    nama={s.ok ? "centang" : "peringatan"}
                    ukuran={18}
                    className={s.ok ? "text-sukses" : "text-redup"}
                  />
                  {s.teks}
                </li>
              ))}
            </ul>
            <p className="mt-3 rounded-xl bg-aksen-lembut px-3 py-2.5 text-[13px] font-semibold text-aksen-lembut-teks">
              Berlaku 90 hari, sampai {formatTanggal.format(berlakuSampai)}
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
