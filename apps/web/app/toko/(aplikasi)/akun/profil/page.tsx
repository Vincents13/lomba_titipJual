import Link from "next/link";
import { redirect } from "next/navigation";
import { wajibPeran } from "@/server/auth/sesi";
import { ambilProfilToko } from "@/server/profil/queries";
import { FormProfilToko } from "@/app/toko/mulai/form-profil-toko";

export default async function HalamanUbahProfil() {
  const pengguna = await wajibPeran("toko");
  const profil = await ambilProfilToko(pengguna.id);
  if (!profil) redirect("/toko/mulai");
  return (
    <main className="mx-auto max-w-3xl space-y-4 px-4 py-6 lg:px-8">
      <Link href="/toko/akun" className="text-sm font-bold text-aksen-tua">← Akun saya</Link>
      <h1 className="text-2xl font-bold">Ubah profil toko</h1>
      <p className="text-sm text-redup">Pin lama tetap tersimpan jika tidak memilih lokasi baru. Foto lama tetap tersimpan jika tidak memilih foto baru.</p>
      <section className="rounded-2xl bg-white">
        <FormProfilToko edit adaLokasi={profil.adaLokasi} awal={{ nama: profil.nama, jenis: profil.jenis, alamat: profil.alamat, keteranganLokasi: profil.keteranganLokasi, kelurahan: profil.kelurahan, kota: profil.kota, kategori: profil.kategori.join(","), komisi: profil.komisi, jadwalSetor: profil.jadwalSetor, kapasitasRak: profil.kapasitasRak }} />
      </section>
    </main>
  );
}
