import Link from "next/link";
import { wajibPeran } from "@/server/auth/sesi";
import { buatKlienServer } from "@/server/supabase/server";
import { keluar } from "@/server/auth/actions";
import { kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { LABEL_JENIS_TOKO } from "@/lib/profil/pilihan";
import { LencanaTerverifikasi } from "@/components/ui/lencana-terverifikasi";

// Ringkasan status verifikasi untuk kartu di halaman akun.
function ringkasVerifikasi(terverifikasi: string | null, menunggu: boolean) {
  if (terverifikasi) return "Terverifikasi · lencana tampil di profilmu";
  if (menunggu) return "Sedang diperiksa admin";
  return "Ajukan dengan nomor WA, alamat, dan KTP";
}

export default async function AkunToko() {
  const pengguna = await wajibPeran("toko");
  const db = await buatKlienServer();
  const [{ data: toko, error }, { data: ajuan }] = await Promise.all([
    db.from("toko").select("nama,jenis,alamat,kota,menerima_titipan,terverifikasi_pada").eq("id", pengguna.id).single(),
    db.from("verifikasi_akun").select("id").eq("pengguna_id", pengguna.id).eq("status", "menunggu").maybeSingle(),
  ]);
  if (error || !toko) throw new Error("Profil toko gagal dimuat.");
  const teksVerifikasi = ringkasVerifikasi(toko.terverifikasi_pada, !!ajuan);
  return (
    <main className="mx-auto max-w-3xl space-y-4 px-4 py-6 lg:px-8">
      <div><p className="text-sm text-redup">Akun Toko</p><h1 className="text-2xl font-bold">Akun saya</h1></div>
      <section className="rounded-2xl bg-white p-5 shadow-halus">
        <p className="text-sm text-redup">{pengguna.nama}</p>
        <div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-bold">{toko.nama}</h2>{toko.terverifikasi_pada && <LencanaTerverifikasi />}</div>
        <p className="text-sm text-redup">{LABEL_JENIS_TOKO[toko.jenis]} · {toko.alamat}, {toko.kota}</p>
      </section>
    <Link href="/toko/pengajuan" className="flex min-h-16 items-center gap-3 rounded-2xl bg-white p-4 shadow-halus"><Ikon nama="dokumen" className="text-aksen" /><span className="flex-1"><span className="block font-bold">Pengajuan titip dan kontrak</span><span className="block text-sm text-redup">Jawab pengajuan UMKM, kontrak, dan chat</span></span><Ikon nama="chevronKanan" /></Link>
    <Link href={`/profil/toko/${pengguna.id}`} className="block rounded-2xl bg-white p-4 font-bold text-aksen-tua">Lihat profil publik →</Link>
    <Link href="/toko/akun/profil" className="block rounded-2xl bg-white p-4 font-bold text-aksen-tua">Ubah profil toko →</Link>
      {/* Aturan titipan diatur di satu tempat: /toko/profil (saklar, kategori, jam buka, pengunjung, retur). */}
      <Link href="/toko/profil" className="flex min-h-16 items-center gap-3 rounded-2xl bg-white p-4 shadow-halus"><Ikon nama="toko" className="text-aksen" /><span className="flex-1"><span className="block font-bold">Aturan menerima titipan</span><span className="block text-sm text-redup">{toko.menerima_titipan ? "Sedang menerima titipan baru" : "Sedang tidak menerima titipan baru"} · kategori, jam buka, pengunjung, retur</span></span><Ikon nama="chevronKanan" /></Link>
      <Link href="/toko/akun/verifikasi" className="flex min-h-16 items-center gap-3 rounded-2xl bg-white p-4 shadow-halus"><Ikon nama="lencana" className="text-aksen" /><span className="flex-1"><span className="block font-bold">Verifikasi akun</span><span className="block text-sm text-redup">{teksVerifikasi}</span></span><Ikon nama="chevronKanan" /></Link>
      <form action={keluar}><button type="submit" className={kelasTombol("garis", true)}>Keluar</button></form>
    </main>
  );
}
