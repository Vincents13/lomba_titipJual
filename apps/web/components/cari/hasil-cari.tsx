"use client";
import { teksReputasi } from "@/lib/reputasi/format";
import { useState } from "react";
import Link from "next/link";
import { Peta, type Koordinat } from "@/components/peta/peta";
import { Ikon } from "@/components/ui/ikon";
import { LencanaTerverifikasi } from "@/components/ui/lencana-terverifikasi";
import { rupiah } from "@/lib/format/angka";
import { LABEL_JENIS_TOKO, LABEL_JADWAL_SETOR } from "@/lib/profil/pilihan";
import type { TokoCari } from "@/server/cari/queries";
type Props = { toko: TokoCari[]; pusat: Koordinat; radius: number; produk: { id: string; kategori: string; harga_setor_standar: number; modal: number | null } };
export function HasilCari({ toko, pusat, radius, produk }: Props) {
  const [mode, setMode] = useState<"daftar" | "peta">("daftar");
  const untung = produk.modal == null ? null : produk.harga_setor_standar - produk.modal;
  return <div className="grid gap-3">
    <div className="grid grid-cols-2 gap-1 rounded-xl bg-white p-1 lg:hidden">{(["daftar","peta"] as const).map(v => <button key={v} type="button" aria-pressed={mode===v} onClick={()=>setMode(v)} className={`min-h-11 rounded-lg text-sm font-semibold ${mode===v?"bg-aksen-lembut text-aksen-tua":"text-redup"}`}>{v==="daftar"?"Daftar":"Peta"}</button>)}</div>
    <p className="text-sm text-redup">{toko.length} toko dalam hasil pencarian</p>
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <div className={`grid gap-3 ${mode==="daftar"?"":"hidden lg:grid"}`}>
        {toko.length===0 && <div className="rounded-2xl bg-white p-8 text-center"><Ikon nama="cari" className="mx-auto text-aksen" ukuran={32}/><h2 className="mt-3 font-bold">Belum ada toko yang cocok</h2><p className="mt-2 text-sm text-redup">Perluas radius atau kurangi filter, lalu terapkan pencarian.</p></div>}
        {toko.map(t => <Link key={t.id} href={`/umkm/cari/${t.id}?produk=${produk.id}&radius=${radius}`} className="overflow-hidden rounded-2xl bg-white shadow-halus hover:ring-1 hover:ring-aksen">
          {t.fotoUrl ? <img src={t.fotoUrl} alt={`Foto ${t.nama}`} className="h-32 w-full object-cover"/> : <div className="grid h-24 place-items-center bg-krem text-redup"><Ikon nama="paket" ukuran={30}/><span className="text-xs">Foto toko</span></div>}
          <div className="grid gap-2 p-4"><div className="flex items-start justify-between gap-2"><div><h2 className="flex flex-wrap items-center gap-1.5 font-bold">{t.nama}{t.terverifikasi_pada && <LencanaTerverifikasi kecil />}</h2><p className="text-xs text-redup">{LABEL_JENIS_TOKO[t.jenis]} · {(t.jarak_m/1000).toLocaleString("id-ID",{maximumFractionDigits:1})} km</p></div><Ikon nama="chevronKanan"/></div>
          <p className="text-sm text-redup">Setor {t.jadwal_setor ? LABEL_JADWAL_SETOR[t.jadwal_setor].toLowerCase() : "belum ditentukan"} · {t.komisi_persen==null?"Komisi belum diisi":`Komisi acuan ${t.komisi_persen}%`}</p>
          {untung!=null && <span className="w-fit rounded bg-matahari px-2 py-1 text-xs font-semibold">Estimasi untung standar {rupiah(untung)}</span>}
          <p className="text-xs text-redup">{t.kategori_diterima.some(k=>k===produk.kategori)?"Kategori sesuai":"Periksa kecocokan kategori"} · {teksReputasi(t.reputasi,"toko")}</p></div>
        </Link>)}
      </div>
      <div className={mode==="peta"?"":"hidden lg:block"}><Peta key={`${mode}-${radius}`} pusat={pusat} radiusKm={radius} pilihan={pusat} pin={toko.map(t=>({id:t.id,nama:t.nama,lat:t.lat,lng:t.lng,href:`/umkm/cari/${t.id}?produk=${produk.id}&radius=${radius}`}))}/><p className="mt-2 text-xs text-redup">Lingkaran menunjukkan radius pencarian. Jarak adalah garis lurus, bukan jarak perjalanan.</p></div>
    </div>
  </div>;
}
