import { Kartu } from "@/components/ui/kartu";
import { tanggalJam } from "@/lib/format/tanggal";
import type { PeristiwaNota } from "@/server/nota/queries";

function judul(p: PeristiwaNota): string {
  switch (p.jenis) {
    case "terbit":
      return "Nota terbit";
    case "disanggah":
      return "Disanggah toko";
    case "direvisi":
      return `Direvisi (versi ${p.versi})`;
    case "dikonfirmasi":
      return "Dikonfirmasi toko";
    case "ditandai_bayar":
      return "Toko menandai bayar";
    case "belum_diterima":
      return "Belum diterima";
    case "uang_diterima":
      return "Uang diterima";
    case "lunas_otomatis":
      return "Lunas otomatis";
  }
}

// Alasan hanya ditampilkan untuk peristiwa yang alasannya ditulis pengguna.
const DENGAN_ALASAN = new Set<PeristiwaNota["jenis"]>(["disanggah", "direvisi", "belum_diterima"]);

// Riwayat nota urut waktu. Tidak bergantung peran: dipakai UMKM dan toko.
export function RiwayatNota({ peristiwa }: { peristiwa: PeristiwaNota[] }) {
  return (
    <Kartu className="grid gap-3 lg:p-5 print:bg-white print:px-0 print:text-black print:shadow-none print:**:text-black">
      <h2 className="text-base font-bold">Riwayat</h2>
      <ol className="grid gap-3">
        {peristiwa.map((p, i) => (
          <li key={p.id} className="relative flex gap-3">
            <span className="flex flex-col items-center" aria-hidden="true">
              <span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-aksen" />
              {i < peristiwa.length - 1 && <span className="mt-1 w-px flex-1 bg-garis" />}
            </span>
            <div className="min-w-0 pb-1">
              <p className="text-sm font-semibold">{judul(p)}</p>
              <p className="text-[13px] text-redup">{tanggalJam(p.pada)}</p>
              {DENGAN_ALASAN.has(p.jenis) && p.alasan && (
                <p className="mt-1 text-sm break-words text-tinta">{p.alasan}</p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </Kartu>
  );
}
