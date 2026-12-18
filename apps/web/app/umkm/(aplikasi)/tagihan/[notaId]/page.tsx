import { notFound } from "next/navigation";
import { AksiTagihanUmkm } from "@/components/alur/aksi-tagihan";
import { ChipStatus, Halaman, JudulHalaman, TombolWa, tglJam, tglPendek } from "@/components/alur/bersama";
import { RincianTagihan } from "@/components/alur/tagihan";
import { rupiah } from "@/lib/format/angka";
import { adalahUuid } from "@/lib/kemitraan/skema";
import { bacaAsal, tautanAsal } from "@/lib/navigasi/asal";
import { detailTagihan } from "@/server/alur/queries";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Detail tagihan · TitipJual" };

export default async function DetailTagihanUmkm({
  params, searchParams,
}: {
  params: Promise<{ notaId: string }>;
  searchParams: Promise<{ dari?: string }>;
}) {
  const [{ notaId }, { dari }] = await Promise.all([params, searchParams]);
  if (!adalahUuid(notaId)) notFound();
  const t = await detailTagihan("umkm", notaId);
  if (!t) notFound();
  return (
    <Halaman>
      <JudulHalaman judul={`Tagihan ${t.pihak}`} sub={`Jatuh tempo ${tglPendek(t.jatuhTempo)}`} kembali={tautanAsal("umkm", bacaAsal(dari), "tagihan")} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <RincianTagihan tagihan={t} rincian={t.rincian} peran="umkm" />
        <aside className="grid gap-3 rounded-2xl bg-white p-4 lg:sticky lg:top-20">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-redup">Total tagihan</span>
            <ChipStatus status={t.status} />
          </div>
          <p className="text-[28px] font-bold tabular-nums">{rupiah(t.total)}</p>
          {t.tandaBayar && (
            <p className="text-sm text-redup">
              Ditandai bayar ({t.tandaBayar.metode}) {tglJam(t.tandaBayar.pada)}{t.tandaBayar.catatan ? ` · ${t.tandaBayar.catatan}` : ""}
            </p>
          )}
          <AksiTagihanUmkm notaId={t.notaId} status={t.status} total={t.total} mandiri={t.mandiri} />
          <TombolWa noWa={t.noWa} pesan={`Halo ${t.pihak}, saya mau menanyakan tagihan titipan ${rupiah(t.total)} (jatuh tempo ${tglPendek(t.jatuhTempo)}).`} />
        </aside>
      </div>
    </Halaman>
  );
}
