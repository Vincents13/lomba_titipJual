import Link from "next/link";
import { TautanKembali } from "@/components/kemitraan/rincian-kontrak";
import { Kartu } from "@/components/ui/kartu";
import { LencanaTerverifikasi } from "@/components/ui/lencana-terverifikasi";
import { Pesan } from "@/components/ui/pesan";
import type { Peran } from "@/lib/auth/peran";
import type { StatusVerifikasi } from "@/server/verifikasi/queries";
import { FormVerifikasi } from "./form-verifikasi";

const TANGGAL: Intl.DateTimeFormatOptions = { timeZone: "Asia/Jakarta", dateStyle: "long" };
const tanggal = (iso: string) => new Date(iso).toLocaleDateString("id-ID", TANGGAL);

// Halaman verifikasi akun untuk UMKM dan toko. Lencana hanya tanda kepercayaan;
// akun yang belum diverifikasi tetap bisa memakai semua fitur.
export function HalamanVerifikasi({ peran, status }: { peran: Peran; status: StatusVerifikasi }) {
  const menunggu = status.terakhir?.status === "menunggu";
  const ditolak = !status.terverifikasiPada && status.terakhir?.status === "ditolak";
  const bisaAjukan = !status.terverifikasiPada && !menunggu;
  const dataKurang = !status.noWa || !status.alamat;

  return (
    <main className="mx-auto grid max-w-2xl grid-cols-1 gap-4 px-4 pt-3 pb-8 lg:px-8 lg:pt-6">
      <TautanKembali href={`/${peran}/akun`}>Akun saya</TautanKembali>
      <header className="grid gap-1">
        <h1 className="text-2xl leading-8 font-bold">Verifikasi akun</h1>
        <p className="text-sm text-redup">
          Akun terverifikasi mendapat lencana <LencanaTerverifikasi kecil /> di profil dan hasil pencarian, sehingga
          {peran === "umkm" ? " toko" : " UMKM"} lebih percaya. Tanpa lencana kamu tetap bisa memakai semua fitur.
        </p>
      </header>

      {status.terverifikasiPada && (
        <Pesan jenis="sukses">Akunmu terverifikasi sejak {tanggal(status.terverifikasiPada)}.</Pesan>
      )}
      {menunggu && status.terakhir && (
        <Pesan jenis="info">
          Permintaanmu sedang diperiksa admin (diajukan {tanggal(status.terakhir.diajukanPada)}). Kamu mendapat
          notifikasi saat sudah diputuskan.
        </Pesan>
      )}
      {ditolak && status.terakhir && (
        <Pesan jenis="galat">
          Permintaan sebelumnya belum disetujui: {status.terakhir.alasanTolak ?? "tanpa alasan"}. Perbaiki lalu ajukan
          lagi.
        </Pesan>
      )}

      <Kartu className="grid gap-3">
        <h2 className="font-bold">Yang diperiksa admin</h2>
        <dl className="grid gap-2 text-sm">
          <div className="grid gap-0.5">
            <dt className="text-redup">Nomor WhatsApp</dt>
            <dd className="font-semibold">{status.noWa ?? "Belum diisi"}</dd>
          </div>
          <div className="grid gap-0.5">
            <dt className="text-redup">Alamat</dt>
            <dd className="font-semibold break-words">{status.alamat || "Belum diisi"}</dd>
          </div>
          <div className="grid gap-0.5">
            <dt className="text-redup">Identitas</dt>
            <dd className="font-semibold">Foto KTP, dicocokkan dengan nama akun</dd>
          </div>
        </dl>
        <p className="text-[13px] text-redup">
          Admin bisa menghubungimu lewat WhatsApp untuk memastikan.{" "}
          <Link href={`/${peran}/akun/profil`} className="font-semibold text-aksen-tua underline">
            Ubah data profil
          </Link>
        </p>
      </Kartu>

      {bisaAjukan &&
        (dataKurang ? (
          <Pesan jenis="galat">Lengkapi nomor WhatsApp dan alamat di profil sebelum mengajukan verifikasi.</Pesan>
        ) : (
          <Kartu>
            <FormVerifikasi />
          </Kartu>
        ))}
    </main>
  );
}
