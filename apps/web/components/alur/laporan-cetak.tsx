import type { ReactNode } from "react";
import { tglPendek } from "@/components/alur/bersama";
import { TombolCetak } from "@/components/alur/tombol-cetak";
import { rupiah } from "@/lib/format/angka";
import { KATEGORI_PENGELUARAN, type KategoriPengeluaran, type RingkasPer } from "@/lib/laporan/akuntansi";
import type { laporanSaya } from "@/server/alur/queries";

type Data = Awaited<ReturnType<typeof laporanSaya>>;

const DIBUAT = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "long", timeStyle: "short" });

function Baris({ label, nilai, tebal, minus }: { label: string; nilai: number; tebal?: boolean; minus?: boolean }) {
  return (
    <tr className={tebal ? "border-t-2 border-black font-bold" : "border-b border-dotted border-neutral-400"}>
      <td className="py-1.5">{label}</td>
      <td className="py-1.5 text-right tabular-nums">{minus && nilai > 0 ? "− " : ""}{rupiah(nilai)}</td>
    </tr>
  );
}

function Tabel({ judul, kolom, baris }: { judul: string; kolom: string[]; baris: ReactNode[][] }) {
  if (!baris.length) return null;
  return (
    <section className="break-inside-avoid">
      <h2 className="mb-1 text-base font-bold">{judul}</h2>
      <table className="w-full border-collapse text-[13px]">
        <thead><tr className="border-b-2 border-black text-left">{kolom.map((k, i) => <th key={k} className={`py-1 ${i > 0 ? "text-right" : ""}`}>{k}</th>)}</tr></thead>
        <tbody>{baris.map((r, i) => <tr key={i} className="border-b border-neutral-300">{r.map((c, j) => <td key={j} className={`py-1 ${j > 0 ? "text-right tabular-nums" : ""}`}>{c}</td>)}</tr>)}</tbody>
      </table>
    </section>
  );
}

const barisPer = (r: RingkasPer) => [r.nama, r.selesai, r.laku, `${r.persen}%`, rupiah(r.pendapatan)];

// Laporan siap cetak. Tombol memanggil dialog cetak browser; pilih "Simpan sebagai PDF" untuk
// mendapatkan berkas PDF. Tanpa pustaka tambahan, angka sama persis dengan halaman Laporan.
export function LaporanCetak({ data, namaUsaha, namaPemilik }: { data: Data; namaUsaha: string; namaPemilik: string }) {
  const u = data.umkm;
  const t = data.toko;
  return (
    <main className="mx-auto grid max-w-[190mm] gap-5 bg-white p-6 text-black print:max-w-none print:p-0">
      <div className="flex items-center justify-between gap-3 print:hidden">
        <p className="text-sm text-neutral-600">Pilih “Simpan sebagai PDF” di jendela cetak.</p>
        <TombolCetak />
      </div>
      <header className="grid gap-1 border-b-2 border-black pb-3">
        <p className="text-sm font-bold">TitipJual</p>
        <h1 className="text-2xl font-bold">Laporan {data.peran === "umkm" ? "usaha" : "titipan toko"}: {namaUsaha}</h1>
        <p className="text-sm">Periode {tglPendek(data.awal)} – {tglPendek(data.akhir)} · Pemilik: {namaPemilik}</p>
        <p className="text-[12px] text-neutral-600">Dihitung dari kunjungan yang sudah dikonfirmasi. Dibuat {DIBUAT.format(new Date())} WIB.</p>
      </header>

      {u && (
        <>
          <section className="break-inside-avoid">
            <h2 className="mb-1 text-base font-bold">Laba rugi</h2>
            <table className="w-full border-collapse text-sm"><tbody>
              <Baris label="Pendapatan (laku × harga setor)" nilai={u.pendapatan} />
              <Baris label="HPP (laku × modal)" nilai={u.hpp} minus />
              <Baris label="Laba kotor" nilai={u.labaKotor} tebal />
              {u.rugiDibuang > 0 && <Baris label="Rugi barang dibuang (data lama)" nilai={u.rugiDibuang} minus />}
              <Baris label="Pengeluaran" nilai={u.pengeluaran} minus />
              <Baris label="Laba bersih" nilai={u.labaBersih} tebal />
            </tbody></table>
            <p className="mt-2 text-[13px]">Barang laku {u.laku} dari {u.selesai} yang selesai dihitung ({u.persenLaku}%). Barang yang masih di rak dihitung di kunjungan berikutnya. Piutang belum dibayar saat ini {rupiah(data.piutang)}.</p>
            {u.modalKosong && <p className="mt-1 text-[12px] text-neutral-600">Sebagian produk belum punya modal per unit, jadi HPP dan laba belum lengkap.</p>}
          </section>
          <Tabel judul="Per produk" kolom={["Produk", "Selesai dihitung", "Laku", "Laku %", "Pendapatan"]} baris={u.perProduk.map(barisPer)} />
          <Tabel judul="Per toko" kolom={["Toko", "Selesai dihitung", "Laku", "Laku %", "Pendapatan"]} baris={u.perToko.map(barisPer)} />
        </>
      )}

      {t && (
        <>
          <section className="break-inside-avoid">
            <h2 className="mb-1 text-base font-bold">Laba rugi titipan</h2>
            <table className="w-full border-collapse text-sm"><tbody>
              <Baris label="Penjualan (laku × harga jual)" nilai={t.penjualan} />
              <Baris label="Wajib setor ke UMKM" nilai={t.wajibSetor} minus />
              <Baris label="Laba titipan" nilai={t.labaTitipan} tebal />
              <Baris label="Pengeluaran" nilai={t.pengeluaran} minus />
              <Baris label="Laba bersih" nilai={t.labaBersih} tebal />
            </tbody></table>
            <p className="mt-2 text-[13px]">Barang laku {t.laku} dari {t.selesai} yang selesai dihitung ({t.persenLaku}%). Hutang ke UMKM saat ini {rupiah(data.piutang)}.</p>
          </section>
          <Tabel judul="Per produk" kolom={["Produk · UMKM", "Selesai dihitung", "Laku", "Laku %", "Penjualan"]}
            baris={t.perProduk.map((p) => [`${p.nama} · ${p.umkm}`, p.selesai, p.laku, `${p.persen}%`, rupiah(p.pendapatan)])} />
        </>
      )}

      <Tabel judul="Pengeluaran" kolom={["Tanggal · kategori", "Jumlah"]}
        baris={data.biaya.map((b) => [`${tglPendek(b.tanggal)} · ${KATEGORI_PENGELUARAN[b.kategori as KategoriPengeluaran] ?? b.kategori}${b.catatan ? ` (${b.catatan})` : ""}`, rupiah(b.jumlah)])} />
    </main>
  );
}
