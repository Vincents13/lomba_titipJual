import Link from "next/link";
import { ChipStatus, Halaman, JudulHalaman, TombolWa, tglPendek } from "@/components/alur/bersama";
import { TombolAkhiri } from "@/components/kemitraan/tombol-kontrak";
import { kelasTombol } from "@/components/ui/gaya";
import { Pesan } from "@/components/ui/pesan";
import { rupiah } from "@/lib/format/angka";
import { teksJadwalBayar } from "@/lib/titip/aturan";
import type { detailMitra } from "@/server/alur/mitra";

type Data = NonNullable<Awaited<ReturnType<typeof detailMitra>>>;

export function DetailMitra({ data, peran, baru = false, kembali = { href: `/${peran}`, label: "Beranda" } }: {
  data: Data;
  peran: "umkm" | "toko";
  baru?: boolean;
  kembali?: { href: string; label: string };
}) {
  return (
    <Halaman sempit>
      <JudulHalaman judul={data.pihak} sub={`Bermitra sejak ${tglPendek(data.sejak)}${data.mandiri ? " · toko mandiri" : ""}`} kembali={kembali}
        aksi={<ChipStatus status={data.status} label={data.status === "berakhir" ? "Berakhir" : data.status === "ditolak" ? "Ditolak" : undefined} />} />
      {baru && <Pesan jenis="sukses">Toko tercatat. Kamu bisa langsung mengantar barang lewat tombol di bawah.</Pesan>}
      <section className="rounded-2xl bg-white p-4 text-sm">
        <h2 className="mb-2 font-bold">Kesepakatan</h2>
        <dl className="grid gap-1.5">
          {!data.mandiri && <div className="flex justify-between gap-3"><dt className="text-redup">Bagian toko minimal</dt><dd className="font-semibold">{data.syarat.komisi ?? 20}%</dd></div>}
          <div className="flex justify-between gap-3"><dt className="text-redup">Lama titip</dt><dd className="font-semibold">{data.syarat.lamaTitip ? `${data.syarat.lamaTitip} hari` : "Ikuti masa simpan produk"}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-redup">Jadwal bayar</dt><dd className="font-semibold">{teksJadwalBayar(data.syarat.jadwalBayar, data.syarat.hariBayar)}</dd></div>
        </dl>
      </section>
      <section className="grid gap-2 rounded-2xl bg-white p-4">
        <h2 className="font-bold">Di rak ({data.diRak} barang)</h2>
        {data.rak.length === 0 ? <p className="text-sm text-redup">Rak kosong.</p> : (
          <ul className="grid gap-1 text-sm">
            {data.rak.map((r, i) => <li key={i} className="flex justify-between gap-3"><span>{r.nama}</span><span className="tabular-nums text-redup">{r.sisa} · ambil {tglPendek(r.ambil)}</span></li>)}
          </ul>
        )}
        {peran === "umkm" && data.status === "aktif" && (data.diRak > 0 || data.mandiri) && (
          <Link href={`/umkm/kunjungan/${data.id}?dari=mitra-${data.id}`} className={kelasTombol("utama", true)}>{data.diRak > 0 ? "Kunjungan" : "Antar barang"}</Link>
        )}
      </section>
      <section className="grid gap-2 rounded-2xl bg-white p-4">
        <h2 className="font-bold">Tagihan</h2>
        {data.tagihan.length === 0 ? <p className="text-sm text-redup">Belum ada tagihan.</p> : (
          <ul className="grid gap-1 text-sm">
            {data.tagihan.slice(0, 8).map((t) => (
              <li key={t.notaId}>
                <Link href={`/${peran}/tagihan/${t.notaId}?dari=mitra-${data.id}`} className="flex min-h-11 items-center justify-between gap-3">
                  <span>{tglPendek(t.jatuhTempo)} · <strong className="tabular-nums">{rupiah(t.total)}</strong></span>
                  <ChipStatus status={t.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      {peran === "umkm" && data.mandiri && data.status === "aktif" && (
        <Link href={`/umkm/toko-mandiri/${data.id}/data`} className={kelasTombol("garis", true)}>Ubah data toko</Link>
      )}
      <TombolWa noWa={data.noWa} pesan={`Halo ${data.pihak}, soal titipan di TitipJual.`} />
      {data.status === "aktif" && (
        <section className="grid gap-2 rounded-2xl bg-white p-4">
          <h2 className="font-bold">Akhiri kemitraan</h2>
          <p className="text-sm text-redup">
            {data.bisaAkhiri
              ? "Rak sudah kosong dan semua tagihan lunas. Setelah diakhiri, titip lagi harus mulai dari titipan pertama."
              : `Bisa diakhiri setelah rak kosong${data.belumLunas > 0 ? ` dan tagihan ${rupiah(data.belumLunas)} lunas` : ""}.`}
          </p>
          {data.bisaAkhiri && (
            <TombolAkhiri kemitraanId={data.id} />
          )}
        </section>
      )}
    </Halaman>
  );
}
