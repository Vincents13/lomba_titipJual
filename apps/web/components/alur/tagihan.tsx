import Link from "next/link";
import { ChipStatus, tglJam, tglPendek } from "@/components/alur/bersama";
import { Ikon } from "@/components/ui/ikon";
import { KeadaanKosong } from "@/components/ui/keadaan-kosong";
import { kelasTombol } from "@/components/ui/gaya";
import { rupiah } from "@/lib/format/angka";
import type { BarisDetail, Tagihan } from "@/server/alur/queries";

export function DaftarTagihan({ tagihan, peran, hariIni }: { tagihan: Tagihan[]; peran: "umkm" | "toko"; hariIni: string }) {
  if (tagihan.length === 0) {
    return (
      <KeadaanKosong
        ikon="uang"
        judul="Belum ada tagihan"
        deskripsi={peran === "umkm"
          ? "Tagihan muncul setelah toko mengonfirmasi hasil kunjunganmu."
          : "Tagihan muncul setelah kamu mengonfirmasi hasil kunjungan UMKM."}
        aksi={peran === "umkm" ? <Link href="/umkm" className={kelasTombol("garis")}>Ke beranda</Link> : undefined}
      />
    );
  }
  const terbuka = tagihan.filter((t) => t.status !== "lunas");
  const lunas = tagihan.filter((t) => t.status === "lunas");
  return (
    <div className="grid gap-5">
      {[{ judul: "Belum selesai", isi: terbuka }, { judul: "Lunas", isi: lunas }].filter((g) => g.isi.length > 0).map((g) => (
        <section key={g.judul} className="grid gap-2">
          <h2 className="text-lg font-bold">{g.judul}</h2>
          <ul className="grid gap-2 lg:grid-cols-2">
            {g.isi.map((t) => (
              <li key={t.notaId}>
                <Link href={`/${peran}/tagihan/${t.notaId}`} className="grid gap-2 rounded-2xl bg-white p-4 hover:ring-2 hover:ring-aksen/20">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-bold">{t.pihak}</p>
                      <p className="text-sm text-redup">
                        {t.jumlahKunjungan} kunjungan · jatuh tempo {t.jatuhTempo === hariIni ? "hari ini" : tglPendek(t.jatuhTempo)}
                      </p>
                    </div>
                    <ChipStatus status={t.status} />
                  </div>
                  <p className="text-xl font-bold tabular-nums">{rupiah(t.total)}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function RincianTagihan({
  tagihan, rincian, peran,
}: {
  tagihan: Tagihan;
  rincian: Map<string, BarisDetail[]>;
  peran: "umkm" | "toko";
}) {
  return (
    <section aria-label="Rincian kunjungan" className="grid gap-3">
      {tagihan.nota.map((n) => {
        const baris = rincian.get(n.id) ?? [];
        return (
          <article key={n.id} className="grid gap-2 rounded-2xl bg-white p-4">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="font-bold">Kunjungan {tglJam(n.dihitungPada)}</h3>
              <Link href={`/${peran}/nota/${n.id}?dari=tagihan`} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-aksen-tua">
                {n.nomor} <Ikon nama="chevronKanan" ukuran={16} />
              </Link>
            </div>
            <table className="w-full text-sm">
              <thead className="text-left text-[13px] text-redup">
                <tr>
                  <th className="py-1 font-medium">Produk</th>
                  <th className="py-1 text-right font-medium">Diantar</th>
                  <th className="py-1 text-right font-medium">Laku</th>
                  <th className="py-1 text-right font-medium">Tagihan</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {baris.map((b) => (
                  <tr key={b.produk} className="border-t border-garis">
                    <td className="py-2">{b.produk}<span className="block text-[12px] text-samar">{rupiah(b.hargaSetor)} / unit</span></td>
                    <td className="py-2 text-right">{b.diantar}</td>
                    <td className="py-2 text-right">{b.laku}</td>
                    <td className="py-2 text-right font-semibold">{rupiah(b.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-garis">
                  <td colSpan={3} className="py-2 font-semibold">Subtotal</td>
                  <td className="py-2 text-right font-bold tabular-nums">{rupiah(n.total)}</td>
                </tr>
              </tfoot>
            </table>
          </article>
        );
      })}
    </section>
  );
}
