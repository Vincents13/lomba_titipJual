import type { Metadata } from "next";
import Link from "next/link";
import { KerangkaAuth } from "@/components/ui/kerangka";
import { Ikon } from "@/components/ui/ikon";
import { FormLupaSandi } from "./form-lupa-sandi";

export const metadata: Metadata = { title: "Lupa kata sandi · TitipJual" };

export default function HalamanLupaSandi() {
  return (
    <KerangkaAuth
      judul="Lupa kata sandi"
      deskripsi="Masukkan email akunmu. Kami kirim tautan untuk membuat kata sandi baru."
    >
      <FormLupaSandi />
      <p className="mt-6 text-center">
        <Link
          href="/masuk"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-aksen-tua hover:underline"
        >
          <Ikon nama="panahKiri" ukuran={18} />
          Kembali ke halaman masuk
        </Link>
      </p>
    </KerangkaAuth>
  );
}
