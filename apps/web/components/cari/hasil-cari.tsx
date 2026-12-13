"use client";
import { teksReputasi } from "@/lib/reputasi/format";
import { useState } from "react";
import { BandingkanToko } from "./bandingkan-toko";
import { kelasTombol } from "@/components/ui/gaya";
import Link from "next/link";
import { Peta, type Koordinat } from "@/components/peta/peta";
import { Ikon } from "@/components/ui/ikon";
import { LencanaTerverifikasi } from "@/components/ui/lencana-terverifikasi";
import { rupiah } from "@/lib/format/angka";
import { perkiraanUntung } from "@/lib/cari/untung";
import { LABEL_JENIS_TOKO, LABEL_JADWAL_SETOR } from "@/lib/profil/pilihan";
import type { TokoCari } from "@/server/cari/queries";
type Props = { toko: TokoCari[]; pusat: Koordinat; radius: number; produk: { id: string; kategori: string; satuan: string; harga_jual: number; harga_setor_standar: number; modal: number | null } };
export function HasilCari({ toko, pusat, radius, produk }: Props) {
  const [mode, setMode] = useState<"daftar" | "peta">("daftar");
  const [dipilih, setDipilih] = useState<string[]>([]);
  const [bandingkan, setBandingkan] = useState(false);
  const pilihan = dipilih.flatMap(id => toko.filter(t => t.id === id));
  const idsAktif = pilihan.map(t => t.id);
  function pilih(id: string) {
    setDipilih(lama => {
      const aktif = lama.filter(i => toko.some(t => t.id === i));
      return aktif.includes(id) ? aktif.filter(i => i !== id) : aktif.length < 3 ? [...aktif, id] : aktif;
    });
  }
  return <div className="grid gap-3">
    <div className="grid grid-cols-2 gap-1 rounded-xl bg-white p-1 lg:hidden">{(["daftar","peta"] as const).map(v => <button key={v} type="button" aria-pressed={mode===v} onClick={()=>setMode(v)} className={`min-h-11 rounded-lg text-sm font-semibold ${mode===v?"bg-aksen-lembut text-aksen-tua":"text-redup"}`}>{v==="daftar"?"Daftar":"Peta"}</button>)}</div>
    <p className="text-sm text-redup">{toko.length} toko ditemukan{toko.length >= 2 && pilihan.length === 0 ? ". Centang 2–3 toko untuk membandingkan aturannya." : ""}</p>
    {pilihan.length > 0 && <section className="grid gap-2 rounded-2xl bg-white p-4 shadow-halus" aria-label="Pilihan perbandingan">
      <h2 className="font-bold">Bandingkan toko ({pilihan.length}/3)</h2>
      <p className="text-sm text-redup" aria-live="polite">{pilihan.length === 3 ? "Batas tiga toko tercapai. Hapus pilihan untuk memilih toko lain." : "Pilih 2–3 toko dari daftar untuk membandingkan aturan titipan."}</p>
      {pilihan.length > 0 && <div className="flex flex-wrap gap-2">{pilihan.map(t => <button key={t.id} type="button" className="min-h-11 rounded-lg border border-garis px-3 text-sm" onClick={() => pilih(t.id)} aria-label={`Hapus ${t.nama} dari perbandingan`}>{t.nama} ×</button>)}</div>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={kelasTombol()} disabled={pilihan.length < 2} aria-expanded={bandingkan && pilihan.length >= 2} onClick={() => setBandingkan(v => !v)}>{bandingkan && pilihan.length >= 2 ? "Tutup perbandingan" : "Bandingkan toko"}</button>
        <button type="button" className={kelasTombol("teks")} disabled={!pilihan.length} onClick={() => { setDipilih([]); setBandingkan(false); }}>Hapus semua</button>
      </div>
    </section>}
    {bandingkan && pilihan.length >= 2 && <BandingkanToko toko={pilihan} produk={produk} radius={radius}/>}
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <div className={`grid gap-3 ${mode==="daftar"?"":"hidden lg:grid"}`}>
        {toko.length===0 && <div className="rounded-2xl bg-white p-8 text-center"><Ikon nama="cari" className="mx-auto text-aksen" ukuran={32}/><h2 className="mt-3 font-bold">Belum ada toko yang cocok</h2><p className="mt-2 text-sm text-redup">Perluas radius atau kurangi filter, lalu terapkan pencarian.</p></div>}
        {toko.map(t => <article key={t.id} className="overflow-hidden rounded-2xl bg-white shadow-halus"><Link href={`/umkm/cari/${t.id}?produk=${produk.id}&radius=${radius}`} className="block hover:ring-1 hover:ring-aksen">
          {t.fotoUrl ? <img src={t.fotoUrl} alt={`Foto ${t.nama}`} className="h-32 w-full object-cover"/> : null}
          <div className="grid gap-2 p-4"><div className="flex items-start justify-between gap-2"><div><h2 className="flex flex-wrap items-center gap-1.5 font-bold">{t.nama}{t.terverifikasi_pada && <LencanaTerverifikasi kecil />}</h2><p className="text-xs text-redup">{LABEL_JENIS_TOKO[t.jenis]} · {(t.jarak_m/1000).toLocaleString("id-ID",{maximumFractionDigits:1})} km</p>{t.keterangan_lokasi && <p className="mt-1 flex items-start gap-1 text-xs text-tinta"><Ikon nama="pin" ukuran={14} className="mt-px shrink-0 text-aksen"/>{t.keterangan_lokasi}</p>}</div><Ikon nama="chevronKanan"/></div>
          <p className="text-sm text-redup">Setor {t.jadwal_setor ? LABEL_JADWAL_SETOR[t.jadwal_setor].toLowerCase() : "belum ditentukan"} · {t.komisi_persen==null?"Komisi belum diisi":`Komisi acuan ${t.komisi_persen}%`}</p>
          {(() => { const u = perkiraanUntung(produk, t.komisi_persen); return u && <span className="w-fit rounded bg-matahari px-2 py-1 text-xs font-semibold">Perkiraan untung {rupiah(u.untung)}/{produk.satuan}{u.dariKomisiToko ? "" : " (harga setor standar)"}</span>; })()}
          <p className="text-xs text-redup">{t.kategori_diterima.some(k=>k===produk.kategori)?"Kategori sesuai":"Periksa kecocokan kategori"} · {teksReputasi(t.reputasi,"toko")}</p></div>
        </Link>
        <label className="flex min-h-12 items-center gap-3 border-t border-garis px-4 py-2 text-sm font-semibold">
          <input type="checkbox" className="size-5 shrink-0 accent-aksen" checked={idsAktif.includes(t.id)} disabled={pilihan.length >= 3 && !idsAktif.includes(t.id)} onChange={() => pilih(t.id)}/>
          Bandingkan {t.nama}
        </label>
        </article>)}
      </div>
      <div className={mode==="peta"?"":"hidden lg:block"}><Peta key={`${mode}-${radius}`} pusat={pusat} radiusKm={radius} pilihan={pusat} pin={toko.map(t=>({id:t.id,nama:t.nama,lat:t.lat,lng:t.lng,href:`/umkm/cari/${t.id}?produk=${produk.id}&radius=${radius}`}))}/><p className="mt-2 text-xs text-redup">Lingkaran menunjukkan radius pencarian. Jarak adalah garis lurus, bukan jarak perjalanan.</p></div>
    </div>
  </div>;
}
