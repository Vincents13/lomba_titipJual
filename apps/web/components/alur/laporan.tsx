import Link from "next/link";
import { Angka, tglPendek } from "@/components/alur/bersama";
import { BatangPersen } from "@/components/alur/angka";
import { FormPengeluaran } from "@/components/alur/form-pengeluaran";
import { Pesan } from "@/components/ui/pesan";
import { FilterTanggal } from "@/components/alur/filter-tanggal";
import { gabung, kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { rupiah } from "@/lib/format/angka";
import { KATEGORI_PENGELUARAN, LABEL_PERIODE, type KategoriPengeluaran, type Periode, type RingkasPer } from "@/lib/laporan/akuntansi";
import { hapusPengeluaran } from "@/server/alur/actions";
import type { laporanSaya } from "@/server/alur/queries";

type Data = Awaited<ReturnType<typeof laporanSaya>>;

function PilihPeriode({ peran, aktif, awal, akhir, hariIni }: { peran: string; aktif: Periode | "kustom"; awal: string; akhir: string; hariIni: string }) {
  const terbuka = aktif === "kustom";
  const cetak = `/${peran}/cetak/laporan?${new URLSearchParams({ dari: awal, sampai: akhir }).toString()}`;
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <nav aria-label="Periode" className="flex flex-wrap gap-2">
          {(Object.keys(LABEL_PERIODE) as Periode[]).map((p) => (
            <Link key={p} href={`/${peran}/laporan?periode=${p}`} aria-current={p === aktif ? "page" : undefined}
              className={gabung("inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold",
                p === aktif ? "bg-aksen text-white" : "border border-garis-isian bg-white")}>
              {LABEL_PERIODE[p]}
            </Link>
          ))}
        </nav>
        <a href={cetak} target="_blank" rel="noopener" className={kelasTombol("garis", false, "ml-auto min-h-11 bg-white px-4 text-sm")}>
          <Ikon nama="dokumen" ukuran={18} />Unduh PDF
        </a>
      </div>
      <details open={terbuka} className="group rounded-2xl bg-white">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 px-4 text-sm font-semibold [&::-webkit-details-marker]:hidden">
          {aktif === "kustom" ? `Tanggal pilihan: ${tglPendek(awal)} – ${tglPendek(akhir)}` : "Pilih tanggal sendiri"}
          <Ikon nama="chevronBawah" ukuran={18} className="transition-transform group-open:rotate-180" />
        </summary>
        <div className="px-0 pb-1 [&>form]:pt-0">
          <FilterTanggal dasar={`/${peran}/laporan`} hariIni={hariIni} dari={aktif === "kustom" ? awal : undefined} sampai={aktif === "kustom" ? akhir : undefined} denganCepat={false} />
        </div>
      </details>
    </div>
  );
}

function Baris({ label, nilai, tebal, minus }: { label: string; nilai: number; tebal?: boolean; minus?: boolean }) {
  return (
    <div className={gabung("flex justify-between gap-3 py-2", tebal && "border-t border-garis font-bold")}>
      <span>{label}</span>
      <span className={gabung("tabular-nums", nilai < 0 && "text-bahaya-teks")}>{minus && nilai > 0 ? "− " : ""}{rupiah(nilai)}</span>
    </div>
  );
}

function TabelPer({ judul, baris, kolomNilai }: { judul: string; baris: RingkasPer[]; kolomNilai: string }) {
  if (baris.length === 0) return null;
  return (
    <section className="grid gap-2 rounded-2xl bg-white p-4">
      <h2 className="text-lg font-bold">{judul}</h2>
      <ul className="grid gap-3">
        {baris.map((r) => (
          <li key={r.key} className="grid gap-1">
            <div className="flex justify-between gap-3 text-sm">
              <span className="font-semibold">{r.nama}</span>
              <span className="tabular-nums">{kolomNilai} {rupiah(r.pendapatan)}</span>
            </div>
            <BatangPersen persen={r.persen} />
            <p className="text-[12px] text-samar">Laku {r.laku} dari {r.diantar} ({r.persen}%)</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function TampilanLaporan({ data, peran, hariIni }: { data: Data; peran: "umkm" | "toko"; hariIni: string }) {
  const u = data.umkm;
  const t = data.toko;
  return (
    <div className="grid gap-4">
      <PilihPeriode peran={peran} aktif={data.periode} awal={data.awal} akhir={data.akhir} hariIni={hariIni} />
      <p className="-mt-2 text-sm text-redup">{tglPendek(data.awal)} – {tglPendek(data.akhir)} · dari kunjungan yang sudah dikonfirmasi</p>

      {u && (
        <>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            <Angka label="Laba bersih" nilai={rupiah(u.labaBersih)} nada={u.labaBersih < 0 ? "buruk" : "baik"} />
            <Angka label="Pendapatan" nilai={rupiah(u.pendapatan)} />
            <Angka label="Persen laku" nilai={`${u.persenLaku}%`} sub={`${u.laku} dari ${u.diantar}`} />
            <Angka label="Piutang (belum dibayar)" nilai={rupiah(data.piutang)} />
          </div>
          {u.modalKosong && <Pesan jenis="info">Sebagian produk belum punya modal per unit, jadi HPP dan laba belum lengkap. Isi modal di Produk saya.</Pesan>}
          <section className="rounded-2xl bg-white p-4 text-sm">
            <h2 className="mb-1 text-lg font-bold">Laba rugi</h2>
            <Baris label="Pendapatan (laku × harga setor)" nilai={u.pendapatan} />
            <Baris label="HPP (laku × modal)" nilai={u.hpp} minus />
            <Baris label="Laba kotor" nilai={u.labaKotor} tebal />
            {u.rugiDibuang > 0 && <Baris label="Rugi barang dibuang (data lama)" nilai={u.rugiDibuang} minus />}
            <Baris label="Pengeluaran" nilai={u.pengeluaran} minus />
            <Baris label="Laba bersih" nilai={u.labaBersih} tebal />
          </section>
          <div className="grid gap-4 lg:grid-cols-2">
            <TabelPer judul="Per produk" baris={u.perProduk} kolomNilai="Pendapatan" />
            <TabelPer judul="Per toko" baris={u.perToko} kolomNilai="Pendapatan" />
          </div>
        </>
      )}

      {t && (
        <>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            <Angka label="Laba titipan" nilai={rupiah(t.labaTitipan)} nada="baik" />
            <Angka label="Penjualan titipan" nilai={rupiah(t.penjualan)} />
            <Angka label="Persen laku" nilai={`${t.persenLaku}%`} sub={`${t.laku} dari ${t.diantar}`} />
            <Angka label="Hutang ke UMKM" nilai={rupiah(data.piutang)} />
          </div>
          <section className="rounded-2xl bg-white p-4 text-sm">
            <h2 className="mb-1 text-lg font-bold">Laba rugi titipan</h2>
            <Baris label="Penjualan (laku × harga jual)" nilai={t.penjualan} />
            <Baris label="Wajib setor ke UMKM" nilai={t.wajibSetor} minus />
            <Baris label="Laba titipan" nilai={t.labaTitipan} tebal />
            <Baris label="Pengeluaran" nilai={t.pengeluaran} minus />
            <Baris label="Laba bersih" nilai={t.labaBersih} tebal />
            <p className="mt-2 text-[12px] text-samar">Harga jual mengikuti harga yang dicantumkan UMKM.</p>
          </section>
          <TabelPer judul="Per produk" baris={t.perProduk.map((p) => ({ ...p, nama: `${p.nama} · ${p.umkm}` }))} kolomNilai="Penjualan" />
        </>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="grid gap-3 rounded-2xl bg-white p-4">
          <h2 className="text-lg font-bold">Catat pengeluaran</h2>
          <FormPengeluaran peran={peran} hariIni={hariIni} />
        </section>
        <section className="grid content-start gap-2 rounded-2xl bg-white p-4">
          <h2 className="text-lg font-bold">Pengeluaran periode ini</h2>
          {data.biaya.length === 0 ? (
            <p className="text-sm text-redup">Belum ada pengeluaran.</p>
          ) : (
            <ul className="grid gap-1 text-sm">
              {data.biaya.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 border-t border-garis py-2 first:border-0">
                  <span className="min-w-0">
                    <strong className="block">{KATEGORI_PENGELUARAN[b.kategori as KategoriPengeluaran] ?? b.kategori}</strong>
                    <span className="text-redup">{tglPendek(b.tanggal)}{b.catatan ? ` · ${b.catatan}` : ""}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="tabular-nums">{rupiah(b.jumlah)}</span>
                    <form action={hapusPengeluaran}>
                      <input type="hidden" name="peran" value={peran} />
                      <input type="hidden" name="id" value={b.id} />
                      <button className="min-h-11 px-2 text-sm font-semibold text-bahaya" aria-label={`Hapus pengeluaran ${rupiah(b.jumlah)}`}>Hapus</button>
                    </form>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
