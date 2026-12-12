import { teksReputasi } from "@/lib/reputasi/format";
import Link from "next/link";
import { notFound } from "next/navigation";
import { detailToko } from "@/server/cari/queries";
import { rupiah } from "@/lib/format/angka";
import { LABEL_JENIS_TOKO, LABEL_JADWAL_SETOR, LABEL_KATEGORI_PRODUK, LABEL_KAPASITAS_RAK } from "@/lib/profil/pilihan";
import { kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { LencanaTerverifikasi } from "@/components/ui/lencana-terverifikasi";
import { TombolLapor } from "@/components/laporan/tombol-lapor";

export default async function DetailTokoPage({ params, searchParams }: { params: Promise<{id:string}>; searchParams: Promise<Record<string,string|string[]|undefined>> }) {
  const {id} = await params;
  const q = await searchParams;
  const hasil = await detailToko(id, {produk: typeof q.produk==="string"?q.produk:undefined,radius:typeof q.radius==="string"?q.radius:undefined});
  if (!hasil) notFound();
  const {toko:t,pilihan:p,jarak,radius,fotoUrl,reputasi} = hasil;
  const kembali = p ? `/umkm/cari?produk=${p.id}&radius=${radius}` : "/umkm/cari";
  const aturan = [["Jenis toko",LABEL_JENIS_TOKO[t.jenis]],["Kategori",t.kategori_diterima.map(k=>LABEL_KATEGORI_PRODUK[k]).join(", ")],["Komisi acuan",t.komisi_persen==null?null:`${t.komisi_persen}%`],["Jadwal setor",t.jadwal_setor?LABEL_JADWAL_SETOR[t.jadwal_setor]:null],["Kapasitas rak",t.kapasitas_rak?LABEL_KAPASITAS_RAK[t.kapasitas_rak]:null],["Tipe pengunjung",t.tipe_pengunjung.join(", ")],["Jam buka",t.jam_buka],["Aturan retur",t.aturan_retur]];
  return <main className="mx-auto grid max-w-4xl gap-4 px-4 py-6 lg:px-8">
    <Link href={kembali} className="text-sm font-semibold text-aksen-tua">← Cari toko</Link>
    {fotoUrl ? <img src={fotoUrl} alt={`Foto ${t.nama}`} className="h-52 w-full rounded-2xl object-cover"/> : <div className="grid h-44 place-content-center gap-2 rounded-2xl bg-garis text-center text-redup"><Ikon nama="paket" ukuran={36} className="mx-auto"/>Foto toko</div>}
    <header className="grid gap-1"><div className="flex flex-wrap gap-2"><span className={`w-fit rounded-lg px-2 py-1 text-xs ${t.menerima_titipan?"bg-sukses-latar text-sukses":"bg-tunggu-latar text-tunggu"}`}>{t.menerima_titipan?"Menerima titipan":"Tidak menerima titipan"}</span>{t.terverifikasi_pada&&<LencanaTerverifikasi/>}{t.lokasi_terverifikasi&&<span className="rounded-lg bg-sukses-latar px-2 py-1 text-xs text-sukses">Lokasi terverifikasi</span>}</div><h1 className="text-2xl font-bold">{t.nama}</h1><p className="text-sm text-redup">{t.alamat} · {t.kota}{jarak!=null?` · ${(jarak/1000).toLocaleString("id-ID",{maximumFractionDigits:1})} km`:""}</p>{t.keterangan_lokasi&&<p className="flex items-start gap-1.5 text-sm"><Ikon nama="pin" ukuran={16} className="mt-0.5 shrink-0 text-aksen"/>{t.keterangan_lokasi}</p>}{t.deskripsi&&<p className="text-sm">{t.deskripsi}</p>}</header>
    <div className="grid items-start gap-4 md:grid-cols-2">
      <section className="grid gap-3 rounded-2xl bg-white p-4 shadow-halus"><h2 className="font-bold">Simulasi untung</h2>{p?<><p className="text-sm text-redup">{p.nama} · per {p.satuan}</p><dl className="grid gap-2 text-sm"><div className="flex justify-between gap-2"><dt>Harga jual</dt><dd className="font-semibold">{rupiah(p.harga_jual)}</dd></div><div className="flex justify-between gap-2"><dt>Harga setor standar</dt><dd className="font-semibold">{rupiah(p.harga_setor_standar)}</dd></div><div className="flex justify-between gap-2"><dt>Bagian toko standar</dt><dd>{rupiah(p.harga_jual-p.harga_setor_standar)}</dd></div><div className="flex justify-between gap-2"><dt>Modal privat</dt><dd>{p.modal==null?"Belum diisi":rupiah(p.modal)}</dd></div></dl>{p.modal!=null&&<p className="rounded-lg bg-matahari p-3 font-bold">Untung {rupiah(p.harga_setor_standar-p.modal)}</p>}<p className="text-xs text-redup">Estimasi berdasarkan harga setor produk. Komisi toko hanya acuan; harga final disepakati dalam kontrak.</p></>:<p className="text-sm text-redup">Pilih produk terlebih dahulu untuk melihat simulasi.</p>}</section>
      <section className="rounded-2xl bg-white p-4 shadow-halus"><h2 className="mb-2 font-bold">Aturan titipan</h2><dl className="divide-y divide-garis text-sm">{aturan.map(([label,nilai])=><div key={label} className="flex justify-between gap-4 py-2"><dt className="shrink-0 text-redup">{label}</dt><dd className="text-right break-words">{nilai||"Belum diisi"}</dd></div>)}</dl><p className="mt-3 text-xs text-redup">{teksReputasi(reputasi,"toko")}</p></section>
    </div>
    <Link href={`/profil/toko/${t.id}`} className={kelasTombol("garis",true)}>Lihat profil publik toko</Link>
    {t.menerima_titipan ? <Link href={`/umkm/kemitraan/ajukan?toko=${t.id}`} className={kelasTombol("utama",true)}>Ajukan kerja sama</Link> : <p className="rounded-xl bg-white p-4 text-center text-sm text-redup">Toko sedang tidak menerima pengajuan baru.</p>}
  </main>;
}
