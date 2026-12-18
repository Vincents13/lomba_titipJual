import Link from "next/link";
import { HalamanAkun } from "@/components/akun/halaman-akun";
import { teksReputasi } from "@/lib/reputasi/format";
import { wajibPeran } from "@/server/auth/sesi";
import { ambilLabelMerintis, ambilProfilUmkm } from "@/server/profil/queries";
import { daftarProdukSaya } from "@/server/produk/queries";
import { reputasiRingkas } from "@/server/reputasi/queries";
import { buatKlienServer } from "@/server/supabase/server";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Akun · TitipJual" };

// Ringkasan status verifikasi untuk baris Verifikasi akun.
function ringkasVerifikasi(terverifikasi: string | null, menunggu: boolean) {
  if (terverifikasi) return "Terverifikasi, lencana tampil di profilmu";
  if (menunggu) return "Sedang diperiksa admin";
  return "Ajukan dengan KTP dan NIK";
}

export default async function AkunUmkm() {
  const pengguna = await wajibPeran("umkm");
  const db = await buatKlienServer();
  const [profil, produk, label, reputasi, { data: usaha }, { data: ajuan }] = await Promise.all([
    ambilProfilUmkm(pengguna.id),
    daftarProdukSaya(),
    ambilLabelMerintis(pengguna.id),
    reputasiRingkas("umkm", [pengguna.id]),
    db.from("umkm").select("terverifikasi_pada").eq("id", pengguna.id).maybeSingle(),
    db.from("verifikasi_akun").select("id").eq("pengguna_id", pengguna.id).eq("status", "menunggu").maybeSingle(),
  ]);
  const terverifikasi = usaha?.terverifikasi_pada ?? null;
  const aktif = produk.filter((p) => p.aktif).length;
  return (
    <HalamanAkun
      peran="umkm"
      namaUsaha={profil?.namaUsaha ?? pengguna.nama}
      namaPemilik={pengguna.nama}
      lokasi={[profil?.kelurahan, profil?.kota].filter(Boolean).join(", ")}
      terverifikasi={!!terverifikasi}
      ringkasan={
        <div className="grid gap-1">
          <p className="font-semibold">{teksReputasi(reputasi.get(pengguna.id), "umkm")}</p>
          {label && (
            <p className="text-redup">
              <span className="font-semibold text-matahari-teks">Sedang Merintis</span> sampai{" "}
              {label.berlakuSampai.toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "long" })}.{" "}
              <Link href="/bantuan?topik=label-merintis#label-merintis" className="font-semibold text-aksen-tua underline">Apa syaratnya?</Link>
            </p>
          )}
        </div>
      }
      hrefUbah="/umkm/akun/profil"
      hrefPublik={`/jelajah/umkm/${pengguna.id}`}
      menuHp={[
        { href: "/umkm/akun/produk", ikon: "paket", judul: "Produk saya", keterangan: `${aktif} produk aktif` },
        { href: "/umkm/toko-mandiri", ikon: "toko", judul: "Toko mandiri", keterangan: "Toko langganan tanpa akun, dicatat sendiri" },
      ]}
      verifikasi={{ href: "/umkm/akun/verifikasi", ikon: "lencana", judul: "Verifikasi akun", keterangan: ringkasVerifikasi(terverifikasi, !!ajuan) }}
    />
  );
}
