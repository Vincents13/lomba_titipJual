import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { KerangkaLangkah } from "@/components/ui/kerangka";
import { wajibPeran } from "@/server/auth/sesi";
import { ambilProfilUmkm, jumlahProdukSaya } from "@/server/profil/queries";
import { FormProfilUmkm } from "./form-profil-umkm";

export const metadata: Metadata = { title: "Profil awal UMKM · TitipJual" };

// Frame 03 prototipe: langkah 1/2 onboarding UMKM.
export default async function HalamanProfilAwalUmkm() {
  const pengguna = await wajibPeran("umkm");
  const profil = await ambilProfilUmkm(pengguna.id);
  // Onboarding sudah lengkap: langsung ke beranda.
  if (profil && (await jumlahProdukSaya(pengguna.id)) > 0) redirect("/umkm");

  return (
    <KerangkaLangkah
      judul="Profil awal UMKM"
      labelLangkah="Langkah 1/2"
      kemajuan={0.5}
      daftarLangkah={["Buat akun", "Pilih peran", "Profil usaha", "Produk pertama"]}
      langkahAktif={2}
      keterangan="Nama usaha dan kelurahan tampil ke toko. Alamat lengkap dan titik lokasimu tidak ditampilkan ke toko."
    >
      <FormProfilUmkm
        awal={
          profil
            ? {
                namaUsaha: profil.namaUsaha,
                lamaUsaha: profil.lamaUsaha,
                rentangOmzet: profil.rentangOmzet,
                alamat: profil.alamat,
                kelurahan: profil.kelurahan,
                kota: profil.kota,
              }
            : {}
        }
        adaLokasi={profil?.adaLokasi ?? false}
        titikAwal={profil?.titik ?? null}
      />
    </KerangkaLangkah>
  );
}
