import Link from "next/link";
import type { ReactNode } from "react";
import { Ikon } from "@/components/ui/ikon";
import { gabung } from "@/components/ui/gaya";
import { rupiah } from "@/lib/format/angka";
import { tanggalPendek } from "@/lib/format/tanggal";
import { LABEL_STATUS_VERSI, bagianToko, teksJatuhTempo, type StatusVersi } from "@/lib/kemitraan/format";
import { LABEL_KATEGORI_PRODUK, type KategoriProduk } from "@/lib/profil/pilihan";
import type { VersiKontrak } from "@/server/kemitraan/queries";
import { Lencana, type NadaLencana } from "./lencana";

export function TautanKembali({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-aksen-tua hover:underline"
    >
      <Ikon nama="panahKiri" ukuran={18} />
      {children}
    </Link>
  );
}

export function KartuBagian({
  judul,
  tambahan,
  children,
  className,
}: {
  judul: ReactNode;
  tambahan?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={gabung("rounded-2xl bg-white p-4 shadow-halus lg:p-5", className)}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-base font-bold">{judul}</h2>
        {tambahan}
      </div>
      {children}
    </section>
  );
}

const NADA_VERSI: Record<StatusVersi, NadaLencana> = {
  disetujui: "sukses",
  ditolak: "bahaya",
  digantikan: "netral",
  menunggu: "tunggu",
};

// `selesai`: kemitraan sudah dibatalkan, ditolak, atau berakhir. Usulan yang masih "menunggu" di
// database tidak bisa lagi disetujui, jadi jangan ditampilkan sebagai menunggu persetujuan.
export function LencanaVersi({ status, berlaku, selesai }: { status: StatusVersi; berlaku?: boolean; selesai?: boolean }) {
  if (berlaku) return <Lencana nada="sukses">Berlaku</Lencana>;
  if (selesai && status === "menunggu") return <Lencana nada="netral">Tidak berlaku</Lencana>;
  return <Lencana nada={NADA_VERSI[status]}>{LABEL_STATUS_VERSI[status]}</Lencana>;
}

// Isi satu versi kontrak. Bila "pembanding" diberikan (versi berlaku atau versi sebelumnya), harga yang
// berubah ditandai agar pihak lain mudah melihat apa yang diusulkan.
export function IsiVersi({
  versi,
  pembanding,
  kategoriDiterima,
}: {
  versi: VersiKontrak;
  pembanding?: VersiKontrak | null;
  kategoriDiterima?: KategoriProduk[];
}) {
  const hargaLama = new Map(pembanding?.item.map((i) => [i.produkId, i] as const) ?? []);
  const produkBaru = new Set(versi.item.map((i) => i.produkId));
  const dihapus = pembanding?.item.filter((i) => !produkBaru.has(i.produkId)) ?? [];

  return (
    <div className="grid gap-4">
      <ul className="grid divide-y divide-garis rounded-xl border border-garis">
        {versi.item.map((i) => {
          const lama = hargaLama.get(i.produkId);
          const setorBerubah = pembanding && lama && lama.hargaSetor !== i.hargaSetor;
          const jualBerubah = pembanding && lama && lama.hargaJual !== i.hargaJual;
          const baru = pembanding && !lama;
          const kategoriCocok =
            !kategoriDiterima || kategoriDiterima.length === 0 || !i.kategori || kategoriDiterima.includes(i.kategori);
          return (
            <li key={i.produkId} className="grid gap-2 px-3.5 py-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-semibold">{i.nama}</p>
                  {i.kategori && <p className="text-[13px] text-redup">{LABEL_KATEGORI_PRODUK[i.kategori]}</p>}
                </div>
                {baru && <Lencana nada="aksen">Produk baru</Lencana>}
                {(setorBerubah || jualBerubah) && <Lencana nada="tunggu">Harga berubah</Lencana>}
              </div>
              <dl className="grid grid-cols-3 gap-2 text-[13px]">
                <div>
                  <dt className="text-redup">Harga jual</dt>
                  <dd className="font-semibold tabular-nums">
                    {jualBerubah && <s className="mr-1 font-normal text-redup">{rupiah(lama!.hargaJual)}</s>}
                    {rupiah(i.hargaJual)}
                  </dd>
                </div>
                <div>
                  <dt className="text-redup">Harga setor</dt>
                  <dd className="font-semibold tabular-nums">
                    {setorBerubah && <s className="mr-1 font-normal text-redup">{rupiah(lama!.hargaSetor)}</s>}
                    {rupiah(i.hargaSetor)}
                  </dd>
                </div>
                <div>
                  <dt className="text-redup">Bagian toko</dt>
                  <dd className="font-semibold tabular-nums">{bagianToko(i.hargaJual, i.hargaSetor).teks}</dd>
                </div>
              </dl>
              {!kategoriCocok && i.kategori && (
                <p className="flex items-start gap-1.5 text-[13px] font-medium text-tunggu">
                  <Ikon nama="peringatan" ukuran={16} className="mt-px shrink-0" />
                  {LABEL_KATEGORI_PRODUK[i.kategori]} tidak termasuk kategori yang biasa diterima toko.
                </p>
              )}
            </li>
          );
        })}
        {dihapus.map((i) => (
          <li key={i.produkId} className="flex items-center justify-between gap-2 px-3.5 py-3 text-redup">
            <span className="truncate text-[15px] line-through">{i.nama}</span>
            <Lencana nada="bahaya">Dikeluarkan</Lencana>
          </li>
        ))}
      </ul>

      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-[13px] text-redup">Pembayaran</dt>
          <dd className="font-semibold">
            {teksJatuhTempo(versi.jenisJatuhTempo, versi.jatuhTempoHari, versi.jatuhTempoTanggal)}
            {pembanding &&
              teksJatuhTempo(pembanding.jenisJatuhTempo, pembanding.jatuhTempoHari, pembanding.jatuhTempoTanggal) !==
                teksJatuhTempo(versi.jenisJatuhTempo, versi.jatuhTempoHari, versi.jatuhTempoTanggal) && (
                <span className="ml-1.5 font-normal text-tunggu">(berubah)</span>
              )}
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-[13px] text-redup">
            Aturan retur
            {pembanding && pembanding.aturanRetur !== versi.aturanRetur && (
              <span className="ml-1.5 text-tunggu">(berubah)</span>
            )}
          </dt>
          <dd className="leading-6 whitespace-pre-line">{versi.aturanRetur}</dd>
        </div>
        {versi.catatan && (
          <div className="sm:col-span-2">
            <dt className="text-[13px] text-redup">Catatan</dt>
            <dd className="leading-6 whitespace-pre-line">{versi.catatan}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}

export function RiwayatVersi({
  versi,
  berlakuId,
  namaPengusul,
  kata = "Diusulkan",
  selesai,
}: {
  versi: VersiKontrak[];
  berlakuId: string | null;
  namaPengusul: (penggunaId: string) => string;
  // Toko mandiri: kesepakatan dicatat UMKM, bukan diusulkan.
  kata?: string;
  selesai?: boolean;
}) {
  return (
    <ol className="grid gap-0">
      {[...versi].reverse().map((v) => (
        <li key={v.id} className="flex items-start gap-3 border-b border-garis py-3 last:border-b-0">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-krem text-[13px] font-bold">
            v{v.versi}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-sm font-semibold">{kata} {namaPengusul(v.diusulkanOleh)}</span>
              <LencanaVersi status={v.status} berlaku={v.id === berlakuId} selesai={selesai} />
            </div>
            <p className="mt-0.5 text-[13px] text-redup">
              {tanggalPendek(v.dibuatPada)}
              {v.berlakuSejak && <> · berlaku sejak {tanggalPendek(v.berlakuSejak)}</>}
              {v.ditolakPada && <> · ditolak {tanggalPendek(v.ditolakPada)}</>}
            </p>
            {v.alasanTolak && <p className="mt-1 text-[13px] leading-5">“{v.alasanTolak}”</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
