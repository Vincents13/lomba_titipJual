import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BilahAksi, IsiLangkah, KerangkaLangkah } from "@/components/ui/kerangka";
import { Ikon, type NamaIkon } from "@/components/ui/ikon";
import { TombolKirim } from "@/components/ui/tombol-kirim";
import { berandaUntuk, type Peran } from "@/lib/auth/peran";
import { pilihPeran } from "@/server/auth/actions";
import { wajibMasuk } from "@/server/auth/sesi";

export const metadata: Metadata = { title: "Pilih peran · TitipJual" };

const KARTU: Array<{ peran: Peran; ikon: NamaIkon; judul: string; keterangan: string }> = [
  { peran: "umkm", ikon: "alatMakan", judul: "Saya UMKM", keterangan: "Saya membuat makanan dan ingin menitip." },
  { peran: "toko", ikon: "toko", judul: "Saya pemilik toko", keterangan: "Saya mau dititipi produk." },
];

// Frame 02 prototipe, tepat sesudah daftar. Peran dipilih di sini (bukan di form daftar)
// karena isian daftar sama untuk kedua peran, sedangkan form profil sesudahnya berbeda.
// Kartu adalah radio asli, jadi bisa dipilih dengan jempol, keyboard,
// atau pembaca layar; tampilan terpilih diatur lewat has-checked tanpa JavaScript.
export default async function HalamanPilihPeran() {
  const pengguna = await wajibMasuk("/pilih-peran");
  if (pengguna.peran) redirect(berandaUntuk(pengguna.peran));
  if (pengguna.isAdmin) redirect("/admin");

  return (
    <KerangkaLangkah
      judul="Mulai akun baru"
      daftarLangkah={["Buat akun", "Pilih peran", "Isi profil"]}
      langkahAktif={1}
      keterangan="Akunmu sudah dibuat. Tinggal dua langkah singkat sebelum mulai."
    >
      <form action={pilihPeran} className="flex flex-1 flex-col">
        <IsiLangkah>
          <div>
            <p className="text-[13px] font-bold text-aksen-tua lg:hidden">Mulai akun baru</p>
            <h1 className="mt-1 text-2xl leading-[30px] font-bold tracking-[-0.3px]">Pilih peranmu</h1>
            <p className="mt-1.5 text-base leading-6 text-redup">
              Pilih cara kamu menggunakan TitipJual. Peran melekat pada akun ini dan tidak bisa diganti.
            </p>
          </div>

          <fieldset className="grid gap-3 lg:grid-cols-2">
            <legend className="sr-only">Peran</legend>
            {KARTU.map((k) => (
              <label
                key={k.peran}
                className="group relative flex cursor-pointer flex-col gap-4 rounded-2xl border-2 border-transparent bg-white p-5 shadow-halus transition-colors has-checked:border-terra-600 lg:border-garis lg:shadow-none lg:has-checked:border-terra-600 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-terra-600"
              >
                <input
                  type="radio"
                  name="peran"
                  value={k.peran}
                  required
                  className="sr-only"
                />
                <span className="flex size-12 items-center justify-center rounded-xl bg-terra-50 text-terra-700">
                  <Ikon nama={k.ikon} ukuran={24} />
                </span>
                <span className="pr-10">
                  <span className="block text-[17px] leading-6 font-bold">{k.judul}</span>
                  <span className="mt-0.5 block text-base leading-6 text-redup">{k.keterangan}</span>
                </span>
                <span className="absolute right-5 bottom-5 flex size-7 items-center justify-center rounded-full border-2 border-garis text-transparent transition-colors group-has-checked:border-terra-600 group-has-checked:bg-terra-600 group-has-checked:text-white">
                  <Ikon nama="centang" ukuran={16} strokeWidth={3} />
                </span>
              </label>
            ))}
          </fieldset>
        </IsiLangkah>

        <BilahAksi>
          <TombolKirim ikon="panahKanan" teksProses="Menyimpan…">
            Lanjut
          </TombolKirim>
        </BilahAksi>
      </form>
    </KerangkaLangkah>
  );
}
