import Link from "next/link";
import { redirect } from "next/navigation";
import { wajibPeran } from "@/server/auth/sesi";
import { ambilProfilUmkm } from "@/server/profil/queries";
import { FormProfilUmkm } from "@/app/umkm/mulai/form-profil-umkm";
import { bacaAsal, tautanAsal } from "@/lib/navigasi/asal";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Ubah profil usaha · TitipJual" };

export default async function HalamanUbahProfil({ searchParams }: { searchParams: Promise<{ dari?: string }> }) {
  const kembali = tautanAsal("umkm", bacaAsal((await searchParams).dari), "akun");
  const pengguna = await wajibPeran("umkm");
  const profil = await ambilProfilUmkm(pengguna.id);
  if (!profil) redirect("/umkm/mulai");
  return (
    <main className="mx-auto max-w-3xl space-y-4 px-4 py-6 lg:px-8">
      <Link href={kembali.href} className="text-sm font-bold text-aksen-tua">← {kembali.label}</Link>
      <h1 className="text-2xl font-bold">Ubah profil usaha</h1>
      <p className="text-sm text-redup">Pin di peta adalah lokasi tersimpan. Geser pin bila usahamu pindah. Alamat lengkap dan titik lokasi tidak ditampilkan ke toko.</p>
      <section className="rounded-2xl bg-white">
        <FormProfilUmkm edit adaLokasi={profil.adaLokasi} titikAwal={profil.titik} awal={{ namaUsaha: profil.namaUsaha, lamaUsaha: profil.lamaUsaha, rentangOmzet: profil.rentangOmzet, alamat: profil.alamat, kelurahan: profil.kelurahan, kota: profil.kota }} />
      </section>
    </main>
  );
}
