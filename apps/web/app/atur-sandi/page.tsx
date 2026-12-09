import type { Metadata } from "next";
import { KerangkaAuth } from "@/components/ui/kerangka";
import { wajibMasuk } from "@/server/auth/sesi";
import { FormAturSandi } from "./form-atur-sandi";

export const metadata: Metadata = { title: "Kata sandi baru · TitipJual" };

// Dibuka dari tautan lupa sandi (sesi pemulihan) atau oleh pengguna yang sudah masuk.
export default async function HalamanAturSandi() {
  await wajibMasuk("/atur-sandi");

  return (
    <KerangkaAuth
      judul="Buat kata sandi baru"
      deskripsi="Setelah disimpan, akunmu otomatis keluar dari perangkat lain."
    >
      <FormAturSandi />
    </KerangkaAuth>
  );
}
