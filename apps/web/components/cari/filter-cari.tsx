"use client";
import { useState } from "react";
import { kelasMasukan, kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { JENIS_TOKO, LABEL_JENIS_TOKO, JADWAL_SETOR, LABEL_JADWAL_SETOR } from "@/lib/profil/pilihan";
import { radiusAwal } from "@/lib/cari/radius";
import type { FilterCari } from "@/server/cari/queries";
type Produk = { id: string; nama: string; masa_simpan_hari: number };
export function FilterPencarian({ produk, pilihan, radius, filter, pengunjung }: { produk: Produk[]; pilihan: string; radius: number; filter: FilterCari; pengunjung: string[] }) {
  const [id, setId] = useState(pilihan);
  const [km, setKm] = useState(radius);
  const p = produk.find(p => p.id === id);
  return <form action="/umkm/cari" method="get" className="grid gap-3 rounded-2xl bg-white p-4 shadow-halus">
    <label className="grid gap-1 text-sm font-semibold">Produk yang ingin dititipkan
      <select name="produk" className={kelasMasukan} value={id} onChange={e => { setId(e.target.value); setKm(radiusAwal(produk.find(p => p.id === e.target.value)?.masa_simpan_hari ?? 60)); }}>
        {produk.map(p => <option key={p.id} value={p.id}>{p.nama} · {p.masa_simpan_hari} hari</option>)}
      </select>
    </label>
    <label className="grid gap-1 rounded-xl bg-aksen-lembut p-3 text-sm text-aksen-tua"><span className="font-bold">Radius {km} km</span><span>Saran awal {radiusAwal(p?.masa_simpan_hari ?? 60)} km dari masa simpan produk</span><input type="range" name="radius" min={1} max={100} step={1} value={km} onChange={e => setKm(Number(e.target.value))} className="w-full accent-aksen"/></label>
    <details className="group rounded-xl border border-garis" open={Boolean(filter.jenis || filter.jadwal || filter.pengunjung || filter.urut === "reputasi")}>
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-3 text-sm font-semibold [&::-webkit-details-marker]:hidden">Filter lainnya (jenis toko, jadwal setor, urutan)<Ikon nama="chevronBawah" ukuran={18} className="shrink-0 text-redup transition-transform group-open:rotate-180"/></summary>
      <div className="grid gap-3 border-t border-garis p-3">
    <div className="grid gap-2 sm:grid-cols-3">
      <label className="grid gap-1 text-sm">Jenis toko<select name="jenis" className={kelasMasukan} defaultValue={filter.jenis ?? ""}><option value="">Semua jenis</option>{JENIS_TOKO.map(v => <option key={v} value={v}>{LABEL_JENIS_TOKO[v]}</option>)}</select></label>
      <label className="grid gap-1 text-sm">Jadwal setor<select name="jadwal" className={kelasMasukan} defaultValue={filter.jadwal ?? ""}><option value="">Semua jadwal</option>{JADWAL_SETOR.map(v => <option key={v} value={v}>{LABEL_JADWAL_SETOR[v]}</option>)}</select></label>
      <label className="grid gap-1 text-sm">Tipe pengunjung<select name="pengunjung" className={kelasMasukan} defaultValue={filter.pengunjung ?? ""}><option value="">Semua pengunjung</option>{[...new Set([...pengunjung, ...(filter.pengunjung ? [filter.pengunjung] : [])])].map(v => <option key={v}>{v}</option>)}</select></label>
    </div>
    <label className="grid gap-1 text-sm sm:max-w-xs">Urutkan<select name="urut" className={kelasMasukan} defaultValue={filter.urut === "reputasi" ? "reputasi" : "jarak"}><option value="jarak">Terdekat</option><option value="reputasi">Reputasi terbaik</option></select></label>
      </div>
    </details>
    <button className={kelasTombol("utama", true, "lg:w-auto lg:justify-self-end lg:px-8")}><Ikon nama="cari" />Cari toko</button>
  </form>;
}
