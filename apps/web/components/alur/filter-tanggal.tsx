import Link from "next/link";
import { kelasTombol } from "@/components/ui/gaya";

const geser = (hariIni: string, hari: number) =>
  new Date(Date.parse(`${hariIni}T00:00:00Z`) - hari * 86_400_000).toISOString().slice(0, 10);

// Filter tanggal dari–sampai (form GET) dengan pilihan cepat. Dipakai di Riwayat dan Laporan.
export function FilterTanggal({ dasar, hariIni, dari, sampai, tersembunyi = {}, label = "Tampilkan", denganCepat = true }: {
  dasar: string; hariIni: string; dari?: string; sampai?: string; tersembunyi?: Record<string, string>; label?: string; denganCepat?: boolean;
}) {
  const tautan = (d: string, s: string) => `${dasar}?${new URLSearchParams({ ...tersembunyi, dari: d, sampai: s }).toString()}`;
  const awalBulan = `${hariIni.slice(0, 8)}01`;
  const cepat = [
    { label: "7 hari", dari: geser(hariIni, 6), sampai: hariIni },
    { label: "30 hari", dari: geser(hariIni, 29), sampai: hariIni },
    { label: "Bulan ini", dari: awalBulan, sampai: hariIni },
  ];
  const reset = Object.keys(tersembunyi).length ? `${dasar}?${new URLSearchParams(tersembunyi).toString()}` : dasar;
  return (
    <form action={dasar} method="get" className="grid gap-3 rounded-2xl bg-white p-4">
      {Object.entries(tersembunyi).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {denganCepat && <div className="flex flex-wrap gap-2">
        {cepat.map((c) => {
          const aktif = c.dari === dari && c.sampai === sampai;
          return (
            <Link key={c.label} href={tautan(c.dari, c.sampai)} aria-current={aktif ? "true" : undefined}
              className={`inline-flex min-h-10 items-center rounded-full px-3.5 text-sm font-semibold ${aktif ? "bg-hijau text-white" : "border border-garis-isian/60"}`}>
              {c.label}
            </Link>
          );
        })}
      </div>}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
        <label className="grid gap-1 text-sm font-semibold">Dari
          <input type="date" name="dari" defaultValue={dari} max={hariIni} required className="h-11 rounded-xl border border-garis-isian px-3 font-normal" />
        </label>
        <label className="grid gap-1 text-sm font-semibold">Sampai
          <input type="date" name="sampai" defaultValue={sampai ?? hariIni} max={hariIni} required className="h-11 rounded-xl border border-garis-isian px-3 font-normal" />
        </label>
        <button className={kelasTombol("utama", false, "min-h-11")}>{label}</button>
        {(dari || sampai) && <Link href={reset} className={kelasTombol("teks", false, "min-h-11")}>Hapus tanggal</Link>}
      </div>
    </form>
  );
}
