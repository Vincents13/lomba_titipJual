import { notFound } from "next/navigation";
import { PesanSekali } from "@/components/ui/pesan-sekali";
import { ChipStatus, Halaman, JudulHalaman, TombolWa, tglJam, tglPendek } from "@/components/alur/bersama";
import { RincianTagihan } from "@/components/alur/tagihan";
import { FormBayar } from "@/components/nota/form-bayar";
import { rupiah } from "@/lib/format/angka";
import { adalahUuid } from "@/lib/kemitraan/skema";
import { bacaAsal, tautanAsal } from "@/lib/navigasi/asal";
import { detailTagihan } from "@/server/alur/queries";
import { tandaiSudahBayar } from "@/server/nota/actions";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Detail tagihan · TitipJual" };

export default async function DetailTagihanToko({
  params, searchParams,
}: {
  params: Promise<{ notaId: string }>;
  searchParams: Promise<{ dibayar?: string; dari?: string }>;
}) {
  const [{ notaId }, { dibayar, dari }] = await Promise.all([params, searchParams]);
  if (!adalahUuid(notaId)) notFound();
  const t = await detailTagihan("toko", notaId);
  if (!t) notFound();
  const bisaBayar = t.status === "belum_dibayar" || t.status === "terlambat" || t.status === "bermasalah";
  return (
    <Halaman>
      <JudulHalaman judul={`Tagihan ${t.pihak}`} sub={`Jatuh tempo ${tglPendek(t.jatuhTempo)}`} kembali={tautanAsal("toko", bacaAsal(dari), "tagihan")} />
      {dibayar === "1" && <PesanSekali hapus={["dibayar"]}>Tercatat sudah dibayar. Menunggu UMKM menandai uang diterima.</PesanSekali>}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <RincianTagihan tagihan={t} rincian={t.rincian} peran="toko" />
        <aside className="grid gap-3 rounded-2xl bg-white p-4 lg:sticky lg:top-20">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-redup">Total yang disetor</span>
            <ChipStatus status={t.status} />
          </div>
          <p className="text-[28px] font-bold tabular-nums">{rupiah(t.total)}</p>
          {t.tandaBayar && !bisaBayar && (
            <p className="text-sm text-redup">Kamu menandai bayar ({t.tandaBayar.metode}) {tglJam(t.tandaBayar.pada)}.</p>
          )}
          {bisaBayar && (
            <FormBayar
              aksi={tandaiSudahBayar}
              isian={{ notaId: t.notaId }}
              nomor={`tagihan ${tglPendek(t.jatuhTempo)}`}
              total={t.total}
              statusTampil={t.status}
              alasanBelumDiterima={null}
              denganKepalaKecil={false}
              tanpaTotal
            />
          )}
          <TombolWa noWa={t.noWa} pesan={`Halo ${t.pihak}, soal tagihan titipan ${rupiah(t.total)} (jatuh tempo ${tglPendek(t.jatuhTempo)}).`} />
        </aside>
      </div>
    </Halaman>
  );
}
