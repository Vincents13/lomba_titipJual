import { HalamanAkun } from "@/components/akun/halaman-akun";
import { LABEL_JENIS_TOKO } from "@/lib/profil/pilihan";
import { wajibPeran } from "@/server/auth/sesi";
import { buatKlienServer } from "@/server/supabase/server";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Akun · TitipJual" };

// Ringkasan status verifikasi untuk baris Verifikasi akun.
function ringkasVerifikasi(terverifikasi: string | null, menunggu: boolean) {
  if (terverifikasi) return "Terverifikasi, lencana tampil di profilmu";
  if (menunggu) return "Sedang diperiksa admin";
  return "Ajukan dengan KTP dan NIK";
}

export default async function AkunToko() {
  const pengguna = await wajibPeran("toko");
  const db = await buatKlienServer();
  const [{ data: toko, error }, { data: ajuan }] = await Promise.all([
    db.from("toko").select("nama,jenis,kelurahan,kota,menerima_titipan,terverifikasi_pada").eq("id", pengguna.id).single(),
    db.from("verifikasi_akun").select("id").eq("pengguna_id", pengguna.id).eq("status", "menunggu").maybeSingle(),
  ]);
  if (error || !toko) throw new Error("Profil toko gagal dimuat.");
  return (
    <HalamanAkun
      peran="toko"
      namaUsaha={toko.nama}
      namaPemilik={pengguna.nama}
      lokasi={[LABEL_JENIS_TOKO[toko.jenis], [toko.kelurahan, toko.kota].filter(Boolean).join(", ")].filter(Boolean).join(" · ")}
      terverifikasi={!!toko.terverifikasi_pada}
      ringkasan={
        <p className={toko.menerima_titipan ? "font-semibold text-hijau-tua" : "font-semibold text-tunggu"}>
          {toko.menerima_titipan ? "Sedang menerima titipan" : "Sedang tidak menerima titipan"}
        </p>
      }
      hrefUbah="/toko/akun/profil"
      hrefPublik={`/jelajah/toko/${pengguna.id}`}
      menuHp={[
        { href: "/toko/profil", ikon: "toko", judul: "Profil toko", keterangan: "Terima titipan, hari dan jam buka, foto" },
      ]}
      verifikasi={{ href: "/toko/akun/verifikasi", ikon: "lencana", judul: "Verifikasi akun", keterangan: ringkasVerifikasi(toko.terverifikasi_pada, !!ajuan) }}
    />
  );
}
