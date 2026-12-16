import Link from "next/link";
import { redirect } from "next/navigation";
import { wajibPeran } from "@/server/auth/sesi";
import { ambilProfilUmkm } from "@/server/profil/queries";
import { FormProfilUmkm } from "@/app/umkm/mulai/form-profil-umkm";

export default async function HalamanUbahProfil() {
  const pengguna = await wajibPeran("umkm");
  const profil = await ambilProfilUmkm(pengguna.id);
  if (!profil) redirect("/umkm/mulai");
  return (
    <main className="mx-auto max-w-3xl space-y-4 px-4 py-6 lg:px-8">
      <Link href="/umkm/akun" className="text-sm font-bold text-aksen-tua">← Akun saya</Link>
      <h1 className="text-2xl font-bold">Ubah profil usaha</h1>
      <p className="text-sm text-redup">Pin lama tetap tersimpan jika tidak memilih lokasi baru. Omzet dan koordinat usaha tetap privat.</p>
      <section className="rounded-2xl bg-white">
        <FormProfilUmkm edit adaLokasi={profil.adaLokasi} awal={{ namaUsaha: profil.namaUsaha, lamaUsaha: profil.lamaUsaha, rentangOmzet: profil.rentangOmzet, alamat: profil.alamat, kelurahan: profil.kelurahan, kota: profil.kota }} />
      </section>
    </main>
  );
}
