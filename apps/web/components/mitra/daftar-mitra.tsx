import Link from "next/link";
import type { ReactNode } from "react";
import { Kartu } from "@/components/ui/kartu";
import { gabung } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { LencanaStatus } from "@/components/ui/lencana-status";
import { rupiah } from "@/lib/format/angka";
import { tanggalPendek } from "@/lib/format/tanggal";
import { tingkatLaku, type KinerjaToko, type RingkasanMitra } from "@/lib/mitra/kinerja";

const formatAngka = new Intl.NumberFormat("id-ID");

function persen(bagian: number, dari: number): string {
  return `${Math.round((100 * bagian) / dari)}%`;
}

// "27 dari 30 (90%)", atau tanda pisah bila belum ada barang keluar.
function teksLaku(k: Pick<KinerjaToko, "laku" | "retur" | "ditarik">): string {
  const keluar = k.laku + k.retur + k.ditarik;
  if (tingkatLaku(k.laku, k.retur, k.ditarik) === null) return "–";
  return `${formatAngka.format(k.laku)} dari ${formatAngka.format(keluar)} (${persen(k.laku, keluar)})`;
}

function teksTepatWaktu(k: KinerjaToko): string {
  const { tepat, dihitung } = k.tepatWaktu;
  return dihitung === 0 ? "–" : `${tepat} dari ${dihitung} (${persen(tepat, dihitung)})`;
}

function Untung({ k }: { k: KinerjaToko }) {
  return (
    <span className="grid justify-items-end lg:justify-items-start">
      <span className="font-bold tabular-nums">{rupiah(k.untung)}</span>
      {k.modalBelumDiisi && <span className="text-xs font-medium text-tunggu">modal belum diisi</span>}
    </span>
  );
}

function BelumLunas({ k }: { k: KinerjaToko }) {
  return (
    <span className="grid justify-items-end lg:justify-items-start">
      <span className={gabung("font-semibold tabular-nums", k.jumlahTerlambat > 0 && "text-bahaya")}>
        {rupiah(k.belumLunas)}
      </span>
      {k.jumlahTerlambat > 0 && (
        <span className="text-xs font-medium text-bahaya">{k.jumlahTerlambat} terlambat</span>
      )}
    </span>
  );
}

function Lencana({ k }: { k: KinerjaToko }) {
  return (
    <>
      {k.mandiri && <LencanaStatus jenis="netral">Toko mandiri</LencanaStatus>}
      {k.berakhir && <LencanaStatus jenis="tunggu">Berakhir</LencanaStatus>}
    </>
  );
}

// Tiga angka ringkasan semua toko dalam periode.
export function RingkasanAtas({ r }: { r: RingkasanMitra }) {
  const kotak = "grid content-start gap-0.5 lg:p-5";
  return (
    <div className="grid grid-cols-3 gap-2 lg:gap-4">
      <Kartu className={kotak}>
        <p className="text-[13px] leading-[18px] text-redup">Untung (perkiraan)</p>
        <p className="text-sm font-bold break-words tabular-nums lg:text-2xl">{rupiah(r.untung)}</p>
      </Kartu>
      <Kartu className={kotak}>
        <p className="text-[13px] leading-[18px] text-redup">Barang laku</p>
        <p className="text-sm font-bold break-words tabular-nums lg:text-2xl">{formatAngka.format(r.laku)}</p>
        {r.keluar > 0 && (
          <p className="text-xs text-redup">
            dari {formatAngka.format(r.keluar)} ({persen(r.laku, r.keluar)})
          </p>
        )}
      </Kartu>
      <Kartu className={kotak}>
        <p className="text-[13px] leading-[18px] text-redup">Belum lunas</p>
        <p className={gabung("text-sm font-bold break-words tabular-nums lg:text-2xl", r.jumlahTerlambat > 0 && "text-bahaya")}>
          {rupiah(r.belumLunas)}
        </p>
        {r.jumlahTerlambat > 0 && <p className="text-xs text-bahaya">{r.jumlahTerlambat} terlambat</p>}
      </Kartu>
    </div>
  );
}

function BarisAngka({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-redup">{label}</dt>
      <dd className="text-right font-semibold tabular-nums">{children}</dd>
    </div>
  );
}

// HP: satu kartu per toko, menaut ke halaman kemitraan.
export function KartuMitra({ toko }: { toko: KinerjaToko[] }) {
  return (
    <ul className="grid gap-3 lg:hidden">
      {toko.map((k) => (
        <li key={k.kemitraanId}>
          <Link
            href={k.href}
            className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen"
          >
            <Kartu className="grid gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="grid gap-1.5">
                  <h2 className="text-base font-bold break-words">{k.nama}</h2>
                  {(k.mandiri || k.berakhir) && (
                    <div className="flex flex-wrap gap-1.5">
                      <Lencana k={k} />
                    </div>
                  )}
                </div>
                <Ikon nama="chevronKanan" className="mt-0.5 shrink-0 text-redup" />
              </div>
              <dl className="grid gap-1.5 text-sm">
                <BarisAngka label="Untung">
                  <Untung k={k} />
                </BarisAngka>
                <BarisAngka label="Laku">{teksLaku(k)}</BarisAngka>
                <BarisAngka label="Setoran">{rupiah(k.setoran)}</BarisAngka>
                <BarisAngka label="Belum lunas">
                  <BelumLunas k={k} />
                </BarisAngka>
                <BarisAngka label="Setor tepat waktu">{teksTepatWaktu(k)}</BarisAngka>
                <BarisAngka label="Di rak">{formatAngka.format(k.diRak)}</BarisAngka>
                <BarisAngka label="Kunjungan terakhir">
                  {k.kunjunganTerakhir ? tanggalPendek(k.kunjunganTerakhir) : "–"}
                </BarisAngka>
              </dl>
            </Kartu>
          </Link>
        </li>
      ))}
    </ul>
  );
}

// Laptop: tabel dengan kolom yang sama; seluruh baris dapat diklik lewat tautan nama toko.
export function TabelMitra({ toko }: { toko: KinerjaToko[] }) {
  const th = "px-4 py-3 text-left text-[13px] font-semibold text-redup";
  const td = "px-4 py-3 align-top tabular-nums";
  return (
    <div className="hidden overflow-x-auto rounded-2xl bg-white shadow-halus lg:block">
      <table className="w-full text-sm">
        <thead className="border-b border-garis">
          <tr>
            <th scope="col" className={th}>Toko</th>
            <th scope="col" className={th}>Untung</th>
            <th scope="col" className={th}>Laku</th>
            <th scope="col" className={th}>Setoran</th>
            <th scope="col" className={th}>Belum lunas</th>
            <th scope="col" className={th}>Setor tepat waktu</th>
            <th scope="col" className={th}>Di rak</th>
            <th scope="col" className={th}>Kunjungan terakhir</th>
          </tr>
        </thead>
        <tbody>
          {toko.map((k) => (
            <tr key={k.kemitraanId} className="relative border-b border-garis last:border-0 hover:bg-krem">
              <td className={td}>
                <Link
                  href={k.href}
                  className="font-bold text-tinta after:absolute after:inset-0 focus-visible:outline-none after:focus-visible:outline-2 after:focus-visible:outline-aksen"
                >
                  {k.nama}
                </Link>
                {(k.mandiri || k.berakhir) && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <Lencana k={k} />
                  </div>
                )}
              </td>
              <td className={td}>
                <Untung k={k} />
              </td>
              <td className={td}>{teksLaku(k)}</td>
              <td className={td}>{rupiah(k.setoran)}</td>
              <td className={td}>
                <BelumLunas k={k} />
              </td>
              <td className={td}>{teksTepatWaktu(k)}</td>
              <td className={td}>{formatAngka.format(k.diRak)}</td>
              <td className={td}>{k.kunjunganTerakhir ? tanggalPendek(k.kunjunganTerakhir) : "–"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Chip tautan (pola sama dengan ChipFilterNota).
export function ChipTautan({
  label,
  pilihan,
}: {
  label: string;
  pilihan: Array<{ href: string; teks: string; dipilih: boolean }>;
}) {
  return (
    <nav aria-label={label} className="-mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0">
      {pilihan.map((c) => (
        <Link
          key={c.href}
          href={c.href}
          aria-current={c.dipilih ? "page" : undefined}
          className={gabung(
            "inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm transition-colors",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen",
            c.dipilih
              ? "border-aksen bg-aksen-lembut font-semibold text-aksen-lembut-teks"
              : "border-garis bg-white font-medium text-tinta hover:bg-krem",
          )}
        >
          {c.teks}
        </Link>
      ))}
    </nav>
  );
}
