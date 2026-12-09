import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { KerangkaAuth } from "@/components/ui/kerangka";
import { Pesan } from "@/components/ui/pesan";
import { amankanLanjut, berandaUntuk } from "@/lib/auth/peran";
import { ambilPengguna } from "@/server/auth/sesi";
import { FormMasuk } from "./form-masuk";

export const metadata: Metadata = { title: "Masuk · TitipJual" };

type Props = {
  searchParams: Promise<{ lanjut?: string; galat?: string }>;
};

export default async function HalamanMasuk({ searchParams }: Props) {
  const { lanjut, galat } = await searchParams;
  const lanjutAman = amankanLanjut(lanjut);

  const pengguna = await ambilPengguna();
  if (pengguna) redirect(lanjutAman && pengguna.peran ? lanjutAman : berandaUntuk(pengguna.peran));

  return (
    <KerangkaAuth judul="Masuk ke TitipJual" deskripsi="Kelola titipan dan setoran dalam satu tempat.">
      {galat === "konfirmasi" && (
        <Pesan jenis="galat" className="mt-5">
          Tautan sudah kedaluwarsa atau pernah dipakai. Coba masuk, atau minta tautan baru.
        </Pesan>
      )}
      <FormMasuk lanjut={lanjutAman ?? ""} />
      <p className="mt-6 text-center text-sm text-redup">
        Belum punya akun?{" "}
        <Link href="/daftar" className="inline-flex min-h-11 items-center font-bold text-aksen-tua hover:underline">
          Daftar
        </Link>
      </p>
    </KerangkaAuth>
  );
}
