import { LencanaStatus } from "@/components/ui/lencana-status";
import type { StatusTampilNota } from "@/lib/nota";

type Jenis = "netral" | "sukses" | "tunggu" | "bahaya";

export const LABEL_STATUS_NOTA: Record<StatusTampilNota, { label: string; jenis: Jenis }> = {
  menunggu_konfirmasi: { label: "Menunggu konfirmasi", jenis: "tunggu" },
  disanggah: { label: "Disanggah toko", jenis: "bahaya" },
  belum_dibayar: { label: "Belum dibayar", jenis: "netral" },
  terlambat: { label: "Terlambat", jenis: "bahaya" },
  dibayar_menurut_toko: { label: "Toko sudah bayar — cek uang", jenis: "tunggu" },
  bermasalah: { label: "Pembayaran bermasalah", jenis: "bahaya" },
  lunas: { label: "Lunas", jenis: "sukses" },
};

export function LencanaNota({ status }: { status: StatusTampilNota }) {
  const { label, jenis } = LABEL_STATUS_NOTA[status];
  return <LencanaStatus jenis={jenis}>{label}</LencanaStatus>;
}
