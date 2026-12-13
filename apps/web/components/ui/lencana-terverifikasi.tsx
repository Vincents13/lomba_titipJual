import { Ikon } from "./ikon";

// Lencana untuk akun yang nomor WA, alamat, dan KTP-nya sudah diperiksa admin.
// Hanya tanda kepercayaan; akun tanpa lencana tetap bisa bertransaksi.
export function LencanaTerverifikasi({ kecil = false }: { kecil?: boolean }) {
  return (
    <span
      title="Nomor WhatsApp, alamat, dan KTP sudah diperiksa admin TitipJual"
      className={
        "inline-flex w-fit items-center gap-1 rounded-lg bg-sukses-latar font-semibold text-sukses " +
        (kecil ? "px-1.5 py-0.5 text-xs" : "px-2 py-1 text-xs")
      }
    >
      <Ikon nama="centang" ukuran={kecil ? 12 : 14} className="shrink-0" />
      Terverifikasi
    </span>
  );
}
