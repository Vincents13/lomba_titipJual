import type { Metadata } from "next";
import Link from "next/link";
import { ChipFilterNota, DaftarNota, teksJatuhTempo } from "@/components/nota/daftar-nota";
import { FormBayar } from "@/components/nota/form-bayar";
import { Kartu } from "@/components/ui/kartu";
import { gabung } from "@/components/ui/gaya";
import { KeadaanKosong } from "@/components/ui/keadaan-kosong";
import { rupiah } from "@/lib/format/angka";
import { tandaiSudahBayar } from "@/server/nota/actions";
import { adalahFilterNota, ambilNota, daftarNota } from "@/server/nota/queries";

export const metadata: Metadata = { title: "Setoran · TitipJual" };

// Frame 04. Atas: nota yang perlu dibayar dan form bayar nota terpilih (?bayar=<id>).
// Bawah: chip filter dan daftar semua nota.
export default async function HalamanSetoranToko({
  searchParams,
}: {
  searchParams: Promise<{ status?: string | string[]; bayar?: string | string[] }>;
}) {
  const { status, bayar } = await searchParams;
  const filter = adalahFilterNota(status) ? status : "semua";
  const { hariIni, adaNota, belumLunas, perluDibayar, nota } = await daftarNota("toko", filter);

  // Bawaan: nota paling mendesak (urutan perluDibayar). Id yang tidak bisa dibayar diabaikan.
  const terpilih = perluDibayar.find((n) => n.id === bayar) ?? perluDibayar[0];
  const detailBayar = terpilih ? await ambilNota("toko", terpilih.id) : null;
  const awalanStatus = filter === "semua" ? "" : `status=${filter}&`;

  return (
    <main className="mx-auto grid max-w-5xl grid-cols-1 gap-4 px-4 pt-4 pb-6 lg:px-8 lg:pt-6 lg:pb-10">
      <header>
        <p className="text-[13px] font-bold text-aksen-tua">
          {belumLunas.jumlah} nota belum lunas · Total {rupiah(belumLunas.total)}
        </p>
        <h1 className="mt-0.5 text-2xl leading-8 font-bold tracking-[-0.3px]">Setoran</h1>
      </header>

      {terpilih && (
        <section aria-labelledby="judul-perlu-dibayar" className="grid gap-4 lg:grid-cols-5 lg:items-start lg:gap-6">
          <div className="grid gap-3 lg:col-span-3">
            <h2 id="judul-perlu-dibayar" className="text-lg font-bold">
              Perlu dibayar
            </h2>
            <ul className="overflow-hidden rounded-2xl bg-white shadow-halus divide-y divide-garis">
              {perluDibayar.map((n) => {
                const dipilih = n.id === terpilih.id;
                return (
                  <li key={n.id}>
                    <Link
                      href={`/toko/setoran?${awalanStatus}bayar=${n.id}`}
                      scroll={false}
                      aria-current={dipilih ? "true" : undefined}
                      className={gabung(
                        "flex items-center gap-3 px-4 py-3.5 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-aksen lg:px-5",
                        dipilih ? "bg-aksen-lembut text-aksen-lembut-teks" : "hover:bg-krem",
                      )}
                    >
                      <span className="grid min-w-0 flex-1 gap-0.5">
                        <span className="truncate text-[15px] font-bold">{n.namaMitra}</span>
                        <span className={gabung("text-[13px]", dipilih ? "" : "text-redup")}>
                          {n.nomor}
                          {n.jatuhTempo && ` · Jatuh tempo ${teksJatuhTempo(n.jatuhTempo, hariIni)}`}
                        </span>
                      </span>
                      <span className="shrink-0 text-right text-[15px] font-bold tabular-nums">{rupiah(n.total)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          {detailBayar && (
            <Kartu className="lg:sticky lg:top-24 lg:col-span-2 lg:p-5">
              {/* key: form baru (metode, foto, catatan, galat kosong) setiap kali nota terpilih berganti. */}
              <FormBayar
                key={detailBayar.id}
                aksi={tandaiSudahBayar}
                isian={{ notaId: detailBayar.id }}
                nomor={detailBayar.nomor}
                total={detailBayar.total}
                statusTampil={detailBayar.statusTampil}
                alasanBelumDiterima={detailBayar.alasanBelumDiterima}
              />
            </Kartu>
          )}
        </section>
      )}

      {!adaNota ? (
        <KeadaanKosong
          ikon="nota"
          judul="Belum ada nota"
          deskripsi="Nota muncul setelah UMKM menghitung sisa di rak kamu."
        />
      ) : (
        <>
          <ChipFilterNota dasar="/toko/setoran" aktif={filter} peran="toko" />
          {nota.length === 0 ? (
            <p className="rounded-2xl bg-white px-4 py-8 text-center text-sm text-redup shadow-halus">
              Tidak ada nota dengan status ini.
            </p>
          ) : (
            <DaftarNota nota={nota} hariIni={hariIni} dasar="/toko/nota" peran="toko" />
          )}
        </>
      )}
    </main>
  );
}
