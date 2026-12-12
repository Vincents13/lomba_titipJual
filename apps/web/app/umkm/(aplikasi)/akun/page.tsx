import { ambilLabelMerintis } from "@/server/profil/queries";
import { reputasiRingkas } from "@/server/reputasi/queries";
import { teksReputasi } from "@/lib/reputasi/format";
import Link from "next/link";
import { wajibPeran } from "@/server/auth/sesi";
import { ambilProfilUmkm } from "@/server/profil/queries";
import { daftarProdukSaya } from "@/server/produk/queries";
import { Kartu } from "@/components/ui/kartu";
import { Ikon } from "@/components/ui/ikon";
import { keluar } from "@/server/auth/actions";
import { buatKlienServer } from "@/server/supabase/server";
import { LencanaTerverifikasi } from "@/components/ui/lencana-terverifikasi";
import { ajakanMenungguUmkm } from "@/server/kemitraan/ajakan";
import { kemitraanPerluTanggapan } from "@/server/kemitraan/tanggapan";

// Ringkasan status verifikasi untuk kartu di halaman akun.
function ringkasVerifikasi(terverifikasi: string | null, menunggu: boolean) {
  if (terverifikasi) return "Terverifikasi · lencana tampil di profilmu";
  if (menunggu) return "Sedang diperiksa admin";
  return "Ajukan dengan nomor WA, alamat, dan KTP";
}
export default async function AkunUmkm() {
  const pengguna = await wajibPeran("umkm");
  const [perlu, ajakan] = await Promise.all([kemitraanPerluTanggapan(pengguna.id, "umkm"), ajakanMenungguUmkm(pengguna.id)]);
  const menungguTanggapan = perlu.length + ajakan.length;
  const [profil, produk] = await Promise.all([ambilProfilUmkm(pengguna.id), daftarProdukSaya()]);
  const label = await ambilLabelMerintis(pengguna.id);
  const rating = (await reputasiRingkas("umkm", [pengguna.id])).get(pengguna.id);
  const db = await buatKlienServer();
  const [{ data: usaha }, { data: ajuan }] = await Promise.all([
    db.from("umkm").select("terverifikasi_pada").eq("id", pengguna.id).maybeSingle(),
    db.from("verifikasi_akun").select("id").eq("pengguna_id", pengguna.id).eq("status", "menunggu").maybeSingle(),
  ]);
  const terverifikasi = usaha?.terverifikasi_pada ?? null;
  const teksVerifikasi = ringkasVerifikasi(terverifikasi, !!ajuan);
  return <main className="mx-auto grid max-w-3xl gap-4 px-4 py-6 lg:px-8">
    <header><p className="text-sm text-redup">Akun UMKM</p><h1 className="text-2xl font-bold">Akun saya</h1></header>
    <Kartu className="flex items-center gap-3"><span className="grid size-12 place-items-center rounded-full bg-aksen text-white"><Ikon nama="akun" /></span><div><div className="flex flex-wrap items-center gap-2"><h2 className="font-bold">{pengguna.nama}</h2>{terverifikasi && <LencanaTerverifikasi />}</div><p className="text-sm text-redup">{profil?.namaUsaha} · {profil?.kelurahan}</p></div></Kartu>
    <Kartu>{label && <div className="mb-2"><span className="rounded-lg bg-aksen-lembut px-2 py-1 text-sm font-bold text-aksen-tua">Sedang Merintis</span><p className="mt-2 text-xs text-redup">Berlaku sampai {label.berlakuSampai.toLocaleDateString("id-ID", {timeZone:"Asia/Jakarta",dateStyle:"long"})}</p></div>}<p className="text-sm font-semibold">{teksReputasi(rating,"umkm")}</p></Kartu>
    <Link href="/umkm/akun/produk"><Kartu className="flex min-h-16 items-center gap-3"><Ikon nama="paket" className="text-aksen"/><div className="flex-1"><h2 className="font-bold">Produk saya</h2><p className="text-sm text-redup">{produk.filter(p=>p.aktif).length} produk aktif</p></div><Ikon nama="chevronKanan"/></Kartu></Link>
    <Link href="/umkm/kemitraan"><Kartu className="flex min-h-16 items-center gap-3"><Ikon nama="dokumen" className="text-aksen"/><div className="flex-1"><h2 className="font-bold">Kemitraan</h2><p className="text-sm text-redup">Ajukan titip ke toko, kontrak, dan chat</p></div>{menungguTanggapan > 0 && <span className="rounded-full bg-bahaya px-2 py-0.5 text-xs font-bold text-white tabular-nums">{menungguTanggapan}<span className="sr-only"> menunggu tanggapanmu</span></span>}<Ikon nama="chevronKanan"/></Kartu></Link>
    <Link href="/umkm/toko-mandiri"><Kartu className="flex min-h-16 items-center gap-3"><Ikon nama="toko" className="text-aksen"/><div className="flex-1"><h2 className="font-bold">Toko mandiri</h2><p className="text-sm text-redup">Toko langganan tanpa akun dan kesepakatannya</p></div><Ikon nama="chevronKanan"/></Kartu></Link>
    <Link href="/umkm/akun/verifikasi" className="flex min-h-16 items-center gap-3 rounded-2xl bg-white p-4 shadow-halus"><Ikon nama="lencana" className="text-aksen" /><span className="flex-1"><span className="block font-bold">Verifikasi akun</span><span className="block text-sm text-redup">{teksVerifikasi}</span></span><Ikon nama="chevronKanan" /></Link>
    <Link href={`/profil/umkm/${pengguna.id}`} className="block rounded-2xl bg-white p-4 font-bold text-aksen-tua">Lihat profil publik →</Link>
    <Link href="/umkm/akun/profil" className="block rounded-2xl bg-white p-4 font-bold text-aksen-tua">Ubah profil usaha →</Link>
    <form action={keluar}><button className="min-h-12 text-sm font-bold text-bahaya">Keluar</button></form>
  </main>;
}
