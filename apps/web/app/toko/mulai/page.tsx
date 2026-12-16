import type { Metadata } from "next";
import { KerangkaLangkah } from "@/components/ui/kerangka";
import { wajibPeran } from "@/server/auth/sesi";
import { ambilProfilToko } from "@/server/profil/queries";
import { FormProfilToko } from "./form-profil-toko";

export const metadata: Metadata = { title: "Profil awal toko · TitipJual" };

// Frame 05 prototipe: onboarding toko dalam satu langkah. Bisa dibuka lagi untuk mengubah isian;
// pengaturan lengkap (jam buka, aturan retur, saklar menerima titipan) ada di halaman profil toko.
export default async function HalamanProfilAwalToko() {
  const pengguna = await wajibPeran("toko");
  const profil = await ambilProfilToko(pengguna.id);

  return (
    <KerangkaLangkah
      judul="Profil awal Toko"
      labelLangkah="Langkah terakhir"
      kemajuan={1}
      daftarLangkah={["Buat akun", "Pilih peran", "Profil toko"]}
      langkahAktif={2}
      keterangan="Tandai lokasi toko dulu, lalu lengkapi identitas dan komisi. UMKM di sekitarmu menemukan toko dari profil ini."
    >
      <FormProfilToko
        awal={
          profil
            ? {
                nama: profil.nama,
                jenis: profil.jenis,
                alamat: profil.alamat,
                keteranganLokasi: profil.keteranganLokasi,
                kelurahan: profil.kelurahan,
                kota: profil.kota,
                kategori: profil.kategori.join(","),
                komisi: profil.komisi,
                kapasitasRak: profil.kapasitasRak,
              }
            : {}
        }
        adaLokasi={profil?.adaLokasi ?? false}
        titikAwal={profil?.titik ?? null}
      />
    </KerangkaLangkah>
  );
}
