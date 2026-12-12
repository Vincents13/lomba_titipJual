import Link from "next/link";
import { Ikon } from "@/components/ui/ikon";
import { LencanaStatus } from "@/components/ui/lencana-status";
import { tambahHari } from "@/lib/nota";
import type { TitipanRakToko } from "@/server/titipan/queries";
import { RakHitung } from "./rak-hitung";

const formatAngka = new Intl.NumberFormat("id-ID");

// "2026-12-08" menjadi "8 Desember 2026".
const TANGGAL_PANJANG = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

// Lencana bila kedaluwarsa terdekat tinggal 1 hari atau kurang. Tanggal "YYYY-MM-DD" dibandingkan
// sebagai teks.
function teksMendesak(kedaluwarsa: string, hariIni: string): string | null {
  if (kedaluwarsa < hariIni) return "Sudah kedaluwarsa";
  if (kedaluwarsa === hariIni) return "Kedaluwarsa hari ini";
  if (kedaluwarsa === tambahHari(hariIni, 1)) return "Kedaluwarsa besok";
  return null;
}

// Kartu satu produk dari satu UMKM di rak toko (frame 05). Seluruh kartu menuju detail kemitraan.
export function KartuRakToko({ titipan, hariIni }: { titipan: TitipanRakToko; hariIni: string }) {
  const mendesak = teksMendesak(titipan.kedaluwarsaTerdekat, hariIni);

  return (
    <Link
      href={`/toko/pengajuan/${titipan.kemitraanId}`}
      className="grid content-start gap-3 rounded-2xl bg-white p-4 shadow-halus transition-colors hover:bg-krem focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen lg:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[13px] font-bold text-aksen-tua">{titipan.namaUmkm}</p>
          <h2 className="truncate text-base font-bold">{titipan.namaProduk}</h2>
          {mendesak && (
            <div className="mt-1.5">
              <LencanaStatus jenis="bahaya" ikon="peringatan">
                {mendesak}
              </LencanaStatus>
            </div>
          )}
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[32px] leading-9 font-extrabold tabular-nums">{formatAngka.format(titipan.sisa)}</p>
          <p className="text-[13px] text-redup">di rak</p>
        </div>
      </div>

      <RakHitung
        ringkas
        nama={titipan.namaProduk}
        satuan={titipan.satuan}
        dititip={titipan.sisa}
        sisa={titipan.sisa}
        retur={0}
        ditarik={0}
      />

      <div className="flex items-center justify-between gap-3 text-sm">
        <span className={mendesak ? "font-semibold text-bahaya" : "text-redup"}>
          {mendesak
            ? "Perlu segera dijual atau diretur"
            : `Kedaluwarsa ${TANGGAL_PANJANG.format(new Date(titipan.kedaluwarsaTerdekat))}`}
        </span>
        <Ikon nama="panahKanan" ukuran={18} className="shrink-0 text-redup" />
      </div>
    </Link>
  );
}
