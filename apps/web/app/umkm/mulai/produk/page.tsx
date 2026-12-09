import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { KerangkaLangkah } from "@/components/ui/kerangka";
import { wajibPeran } from "@/server/auth/sesi";
import { ambilProfilUmkm } from "@/server/profil/queries";
import { FormProdukPertama } from "./form-produk-pertama";

export const metadata: Metadata = { title: "Produk pertama · TitipJual" };

// Frame 04 prototipe: langkah 2/2 onboarding UMKM.
export default async function HalamanProdukPertama() {
  const pengguna = await wajibPeran("umkm");
  if (!(await ambilProfilUmkm(pengguna.id))) redirect("/umkm/mulai");

  return (
    <KerangkaLangkah
      judul="Produk pertama UMKM"
      labelLangkah="Langkah 2/2"
      kemajuan={1}
      daftarLangkah={["Buat akun", "Pilih peran", "Profil usaha", "Produk pertama"]}
      langkahAktif={3}
      keterangan="Satu produk cukup untuk mulai mencari toko. Modal hanya terlihat olehmu, toko tidak bisa membacanya."
    >
      <FormProdukPertama />
    </KerangkaLangkah>
  );
}
