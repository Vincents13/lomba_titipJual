import Link from "next/link";
import type { ReactNode } from "react";
import { ChipStatus, tglJam, tglPendek } from "@/components/alur/bersama";
import { KeadaanKosong } from "@/components/ui/keadaan-kosong";
import { rupiah } from "@/lib/format/angka";
import { KATEGORI_PENGELUARAN, type KategoriPengeluaran } from "@/lib/laporan/akuntansi";
import type { riwayatBiaya, riwayatKunjungan, riwayatPembayaran, riwayatPengantaran } from "@/server/alur/queries";

function Daftar({ kosong, children }: { kosong: boolean; children: ReactNode }) {
  if (kosong) return <KeadaanKosong ikon="jam" judul="Belum ada riwayat" deskripsi="Catatan akan muncul di sini setelah ada transaksi." />;
  return <ul className="grid gap-2 lg:grid-cols-2">{children}</ul>;
}

export function RiwayatPengantaran({ data }: { data: Awaited<ReturnType<typeof riwayatPengantaran>> }) {
  return (
    <Daftar kosong={data.length === 0}>
      {data.map((s) => (
        <li key={s.id} className="grid gap-1 rounded-2xl bg-white p-4">
          <div className="flex justify-between gap-3"><strong className="truncate">{s.pihak}</strong><span className="shrink-0 text-sm text-redup">{tglJam(s.pada)}</span></div>
          <p className="text-sm text-redup">{s.produk}</p>
          <p className="text-sm tabular-nums">{s.barang} barang · nilai setor {rupiah(s.nilai)}</p>
        </li>
      ))}
    </Daftar>
  );
}

export function RiwayatKunjungan({ data, peran }: { data: Awaited<ReturnType<typeof riwayatKunjungan>>; peran: "umkm" | "toko" }) {
  return (
    <Daftar kosong={data.length === 0}>
      {data.map((n) => (
        <li key={n.id}>
          <Link href={`/${peran}/nota/${n.id}`} className="grid gap-1 rounded-2xl bg-white p-4 hover:ring-2 hover:ring-aksen/20">
            <div className="flex items-start justify-between gap-3">
              <span className="min-w-0"><strong className="block truncate">{n.pihak}</strong><span className="text-sm text-redup">{tglJam(n.pada)} · {n.nomor}{n.foto ? " · dari foto nota" : ""}</span></span>
              <ChipStatus status={n.status} />
            </div>
            <p className="font-semibold tabular-nums">{rupiah(n.total)}</p>
          </Link>
        </li>
      ))}
    </Daftar>
  );
}

const LABEL_BAYAR: Record<string, string> = { menunggu: "Menunggu dicek UMKM", diterima: "Diterima", ditolak: "Belum diterima" };

export function RiwayatPembayaran({ data, peran }: { data: Awaited<ReturnType<typeof riwayatPembayaran>>; peran: "umkm" | "toko" }) {
  return (
    <Daftar kosong={data.length === 0}>
      {data.map((p) => (
        <li key={p.id}>
          <Link href={`/${peran}/tagihan/${p.notaId}`} className="grid gap-1 rounded-2xl bg-white p-4 hover:ring-2 hover:ring-aksen/20">
            <div className="flex justify-between gap-3"><strong className="truncate">{p.pihak}</strong><span className="shrink-0 text-sm text-redup">{tglJam(p.pada)}</span></div>
            <p className="text-sm text-redup">{p.metode === "transfer" ? "Transfer" : "Tunai"} · {LABEL_BAYAR[p.status] ?? p.status} · {p.nomor}</p>
            <p className="font-semibold tabular-nums">{rupiah(p.jumlah)}</p>
          </Link>
        </li>
      ))}
    </Daftar>
  );
}

export function RiwayatBiaya({ data }: { data: Awaited<ReturnType<typeof riwayatBiaya>> }) {
  return (
    <Daftar kosong={data.length === 0}>
      {data.map((b) => (
        <li key={b.id} className="flex justify-between gap-3 rounded-2xl bg-white p-4">
          <span><strong className="block">{KATEGORI_PENGELUARAN[b.kategori as KategoriPengeluaran] ?? b.kategori}</strong><span className="text-sm text-redup">{tglPendek(b.tanggal)}{b.catatan ? ` · ${b.catatan}` : ""}</span></span>
          <span className="font-semibold tabular-nums">{rupiah(b.jumlah)}</span>
        </li>
      ))}
    </Daftar>
  );
}
