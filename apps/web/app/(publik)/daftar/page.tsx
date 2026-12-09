import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { KerangkaAuth } from "@/components/ui/kerangka";
import { berandaUntuk } from "@/lib/auth/peran";
import { ambilPengguna } from "@/server/auth/sesi";
import { FormDaftar } from "./form-daftar";

export const metadata: Metadata = { title: "Daftar · TitipJual" };

// Isian daftar sama untuk UMKM dan toko, jadi peran dipilih sesudahnya di /pilih-peran.
export default async function HalamanDaftar() {
  const pengguna = await ambilPengguna();
  if (pengguna) redirect(berandaUntuk(pengguna.peran));

  return (
    <KerangkaAuth
      judul="Buat akun TitipJual"
      deskripsi="Gratis. Setelah ini kamu memilih peran dan mengisi profil singkat."
    >
      <FormDaftar />
      <p className="mt-6 text-center text-sm text-redup">
        Sudah punya akun?{" "}
        <Link href="/masuk" className="inline-flex min-h-11 items-center font-bold text-aksen-tua hover:underline">
          Masuk
        </Link>
      </p>
    </KerangkaAuth>
  );
}
