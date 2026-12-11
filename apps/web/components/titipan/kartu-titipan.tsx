import Link from "next/link";
import { Kartu } from "@/components/ui/kartu";
import { kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { LencanaStatus } from "@/components/ui/lencana-status";
import { tanggalPendek } from "@/lib/format/tanggal";
import type { TitipanToko } from "@/server/titipan/queries";

const formatAngka = new Intl.NumberFormat("id-ID");

// Selisih hari kalender antara dua tanggal "YYYY-MM-DD".
function selisihHari(dari: string, ke: string): number {
  return Math.round((Date.parse(ke) - Date.parse(dari)) / 86_400_000);
}

// Peringatan kedaluwarsa bila tanggal terdekat tinggal 2 hari atau kurang.
function LencanaKedaluwarsa({ tanggal, hariIni }: { tanggal: string; hariIni: string }) {
  const sisaHari = selisihHari(hariIni, tanggal);
  if (sisaHari > 2) return null;
  return (
    <LencanaStatus jenis={sisaHari <= 0 ? "bahaya" : "tunggu"} ikon="peringatan">
      {sisaHari === 1 ? "Kedaluwarsa besok" : `Kedaluwarsa ${tanggalPendek(tanggal)}`}
    </LencanaStatus>
  );
}

export function KartuTitipan({ toko, hariIni }: { toko: TitipanToko; hariIni: string }) {
  const kosong = toko.produk.length === 0;

  return (
    <Kartu className="grid content-start gap-3 lg:p-5">
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-aksen-lembut text-aksen-tua">
          <Ikon nama="toko" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base font-bold">{toko.nama}</h2>
          <p className="text-sm text-redup">
            {kosong ? "Rak kosong" : `${formatAngka.format(toko.totalDiRak)} ${toko.satuan} di rak`}
          </p>
        </div>
      </div>

      {(toko.nota.length > 0 || toko.kedaluwarsaTerdekat) && (
        <div className="flex flex-wrap gap-2 empty:hidden">
          {toko.nota.map((n) => (
            <Link
              key={n.id}
              href={`/umkm/nota/${n.id}`}
              className="rounded-lg hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen"
            >
              {n.status === "disanggah" ? (
                <LencanaStatus jenis="bahaya" ikon="nota">
                  Nota {n.nomor} disanggah
                </LencanaStatus>
              ) : (
                <LencanaStatus jenis="tunggu" ikon="nota">
                  Nota {n.nomor} menunggu konfirmasi
                </LencanaStatus>
              )}
            </Link>
          ))}
          {toko.kedaluwarsaTerdekat && <LencanaKedaluwarsa tanggal={toko.kedaluwarsaTerdekat} hariIni={hariIni} />}
        </div>
      )}

      {!kosong && (
        <ul className="grid gap-1.5 border-t border-garis pt-3">
          {toko.produk.map((p) => (
            <li key={p.produkId} className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate">{p.nama}</span>
              <span className="shrink-0 font-semibold tabular-nums">
                {formatAngka.format(p.jumlah)} {p.satuan}
              </span>
            </li>
          ))}
        </ul>
      )}

      {toko.kedaluwarsaTerdekat && (
        <p className="flex items-center gap-1.5 text-[13px] text-redup">
          <Ikon nama="kalender" ukuran={16} className="shrink-0" />
          Kedaluwarsa terdekat {tanggalPendek(toko.kedaluwarsaTerdekat)}
        </p>
      )}

      <div className={kosong ? "mt-1 grid" : "mt-1 grid grid-cols-2 gap-2"}>
        {/* Bila ada nota terbuka, tombol tetap ada; halaman hitung yang menjelaskan. */}
        {!kosong && (
          <Link href={`/umkm/titipan/${toko.kemitraanId}/hitung`} className={kelasTombol("utama", true)}>
            <Ikon nama="nota" />
            Hitung sisa
          </Link>
        )}
        <Link href={`/umkm/titipan/antar?mitra=${toko.kemitraanId}`} className={kelasTombol("garis", true)}>
          <Ikon nama="paket" />
          Antar barang
        </Link>
      </div>
    </Kartu>
  );
}
