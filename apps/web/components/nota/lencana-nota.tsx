import { LencanaStatus } from "@/components/ui/lencana-status";
import type { StatusTampilNota } from "@/lib/nota";
import type { PeranNota } from "@/server/nota/queries";

type Jenis = "netral" | "sukses" | "tunggu" | "bahaya";

// Label status nota dari sudut pandang tiap pihak.
export const LABEL_STATUS_NOTA: Record<PeranNota, Record<StatusTampilNota, { label: string; jenis: Jenis }>> = {
  umkm: {
    menunggu_konfirmasi: { label: "Menunggu konfirmasi", jenis: "tunggu" },
    disanggah: { label: "Disanggah toko", jenis: "bahaya" },
    belum_dibayar: { label: "Belum dibayar", jenis: "netral" },
    terlambat: { label: "Terlambat", jenis: "bahaya" },
    dibayar_menurut_toko: { label: "Toko sudah bayar — cek uang", jenis: "tunggu" },
    bermasalah: { label: "Pembayaran bermasalah", jenis: "bahaya" },
    lunas: { label: "Lunas", jenis: "sukses" },
  },
  toko: {
    menunggu_konfirmasi: { label: "Perlu dikonfirmasi", jenis: "tunggu" },
    disanggah: { label: "Menunggu revisi UMKM", jenis: "tunggu" },
    belum_dibayar: { label: "Belum dibayar", jenis: "netral" },
    terlambat: { label: "Terlambat", jenis: "bahaya" },
    dibayar_menurut_toko: { label: "Menunggu UMKM cek", jenis: "tunggu" },
    bermasalah: { label: "Pembayaran bermasalah", jenis: "bahaya" },
    lunas: { label: "Lunas", jenis: "sukses" },
  },
};

export function LencanaNota({ status, peran }: { status: StatusTampilNota; peran: PeranNota }) {
  const { label, jenis } = LABEL_STATUS_NOTA[peran][status];
  return <LencanaStatus jenis={jenis}>{label}</LencanaStatus>;
}
