// Jatuh tempo dan status tampil nota. Semua tanggal adalah string "YYYY-MM-DD" menurut
// kalender Asia/Jakarta, dan dihitung dengan aritmetika tanggal UTC agar zona waktu
// perangkat tidak memengaruhi hasil.
//
// Keputusan pemilik (10 Des 2026): jatuh tempo dihitung dari tanggal nota terbit, tidak
// bergeser saat revisi, dan tidak lebih awal dari tanggal nota dikonfirmasi.
import { GalatNota, type JenisJatuhTempo, type StatusNota, type StatusTampilNota, type TanggalWib } from "./tipe";

const POLA_TANGGAL = /^(\d{4})-(\d{2})-(\d{2})$/;
const SEHARI_MS = 86_400_000;

function uraiTanggal(tanggal: TanggalWib, label: string): { tahun: number; bulan: number; hari: number } {
  const cocok = POLA_TANGGAL.exec(tanggal);
  if (cocok) {
    const tahun = Number(cocok[1]);
    const bulan = Number(cocok[2]);
    const hari = Number(cocok[3]);
    const d = new Date(Date.UTC(tahun, bulan - 1, hari));
    if (d.getUTCFullYear() === tahun && d.getUTCMonth() === bulan - 1 && d.getUTCDate() === hari) {
      return { tahun, bulan, hari };
    }
  }
  throw new GalatNota(`${label} harus tanggal dengan format YYYY-MM-DD.`);
}

function formatUtc(ms: number): TanggalWib {
  return new Date(ms).toISOString().slice(0, 10);
}

export function tambahHari(tanggal: TanggalWib, jumlah: number): TanggalWib {
  const { tahun, bulan, hari } = uraiTanggal(tanggal, "Tanggal");
  return formatUtc(Date.UTC(tahun, bulan - 1, hari) + jumlah * SEHARI_MS);
}

const FORMAT_WIB = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// Waktu (ISO atau Date) menjadi tanggal kalender WIB, misalnya
// "2026-12-09T18:30:00Z" menjadi "2026-12-10".
export function keTanggalWib(waktu: string | Date): TanggalWib {
  const d = typeof waktu === "string" ? new Date(waktu) : waktu;
  if (Number.isNaN(d.getTime())) throw new GalatNota("Waktu tidak valid.");
  const bagian = Object.fromEntries(FORMAT_WIB.formatToParts(d).map((p) => [p.type, p.value]));
  return `${bagian.year}-${bagian.month}-${bagian.day}`;
}

export interface AturanJatuhTempo {
  jenis: JenisJatuhTempo;
  // Untuk h_plus: 1–90 hari setelah nota terbit.
  hari?: number | null;
  // Untuk tanggal_tetap: tanggal 1–28 setiap bulan.
  tanggal?: number | null;
}

function jatuhTempoDariTerbit(aturan: AturanJatuhTempo, terbit: TanggalWib): TanggalWib {
  switch (aturan.jenis) {
    case "saat_kunjungan":
      return terbit;
    case "h_plus": {
      const hari = aturan.hari;
      if (hari == null || !Number.isInteger(hari) || hari < 1 || hari > 90) {
        throw new GalatNota("Jatuh tempo H+X harus 1 sampai 90 hari.");
      }
      return tambahHari(terbit, hari);
    }
    case "tanggal_tetap": {
      const tgl = aturan.tanggal;
      if (tgl == null || !Number.isInteger(tgl) || tgl < 1 || tgl > 28) {
        throw new GalatNota("Jatuh tempo tanggal tetap harus tanggal 1 sampai 28.");
      }
      // Kemunculan pertama tanggal itu pada atau setelah tanggal terbit.
      const { tahun, bulan, hari } = uraiTanggal(terbit, "Tanggal terbit");
      const bulanJatuhTempo = hari <= tgl ? bulan - 1 : bulan; // indeks 0; Date.UTC menangani Des → Jan
      return formatUtc(Date.UTC(tahun, bulanJatuhTempo, tgl));
    }
    default:
      throw new GalatNota("Jenis jatuh tempo tidak dikenal.");
  }
}

// tanggalDikonfirmasi kosong untuk pratinjau sebelum toko mengonfirmasi.
export function hitungJatuhTempo(
  aturan: AturanJatuhTempo,
  tanggalTerbit: TanggalWib,
  tanggalDikonfirmasi: TanggalWib | null = null,
): TanggalWib {
  uraiTanggal(tanggalTerbit, "Tanggal terbit");
  const hasil = jatuhTempoDariTerbit(aturan, tanggalTerbit);
  if (tanggalDikonfirmasi == null) return hasil;
  uraiTanggal(tanggalDikonfirmasi, "Tanggal dikonfirmasi");
  // String YYYY-MM-DD dapat dibandingkan langsung.
  return tanggalDikonfirmasi > hasil ? tanggalDikonfirmasi : hasil;
}

// "Terlambat" = belum dibayar dan jatuh tempo sudah lewat (hari jatuh tempo belum terlambat).
export function statusTampil(
  status: StatusNota,
  jatuhTempo: TanggalWib | null,
  hariIni: TanggalWib,
): StatusTampilNota {
  uraiTanggal(hariIni, "Hari ini");
  if (status !== "belum_dibayar" || jatuhTempo == null) return status;
  uraiTanggal(jatuhTempo, "Jatuh tempo");
  return jatuhTempo < hariIni ? "terlambat" : status;
}
