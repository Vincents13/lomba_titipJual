import Link from "next/link";
import { wajibPeran } from "@/server/auth/sesi";
import { buatKlienServer } from "@/server/supabase/server";
import { keluar } from "@/server/auth/actions";
import { FormAturanToko } from "@/components/toko/form-aturan";
import { kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { LABEL_JENIS_TOKO } from "@/lib/profil/pilihan";

export default async function AkunToko() {
  const pengguna = await wajibPeran("toko");
  const db = await buatKlienServer();
  const { data: toko, error } = await db.from("toko").select("nama,jenis,alamat,kota,menerima_titipan,kategori_diterima,komisi_persen,jadwal_setor,kapasitas_rak,jam_buka,aturan_retur,tipe_pengunjung").eq("id", pengguna.id).single();
  if (error || !toko) throw new Error("Profil toko gagal dimuat.");
  return (
    <main className="mx-auto max-w-3xl space-y-4 px-4 py-6 lg:px-8">
      <div><p className="text-sm text-redup">Akun Toko</p><h1 className="text-2xl font-bold">Akun saya</h1></div>
      <section className="rounded-2xl bg-white p-5 shadow-halus">
        <p className="text-sm text-redup">{pengguna.nama}</p>
        <h2 className="text-lg font-bold">{toko.nama}</h2>
        <p className="text-sm text-redup">{LABEL_JENIS_TOKO[toko.jenis]} · {toko.alamat}, {toko.kota}</p>
      </section>
    <Link href="/toko/pengajuan" className="flex min-h-16 items-center gap-3 rounded-2xl bg-white p-4 shadow-halus"><Ikon nama="dokumen" className="text-aksen" /><span className="flex-1"><span className="block font-bold">Pengajuan titip dan kontrak</span><span className="block text-sm text-redup">Jawab pengajuan UMKM, kontrak, dan chat</span></span><Ikon nama="chevronKanan" /></Link>
    <Link href="/toko/akun/profil" className="block rounded-2xl bg-white p-4 font-bold text-aksen-tua">Ubah profil toko →</Link>
      <FormAturanToko toko={toko} />
      <form action={keluar}><button type="submit" className={kelasTombol("garis", true)}>Keluar</button></form>
    </main>
  );
}
