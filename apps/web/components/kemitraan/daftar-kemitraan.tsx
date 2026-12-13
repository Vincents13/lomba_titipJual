import Link from "next/link";
import type { ReactNode } from "react";
import { Ikon } from "@/components/ui/ikon";
import { tanggalPendek } from "@/lib/format/tanggal";
import { JUDUL_TAHAP, labelStatusKemitraan, type Tahap } from "@/lib/kemitraan/format";
import type { RingkasanKemitraan } from "@/server/kemitraan/queries";
import { Lencana, type NadaLencana } from "./lencana";

const URUTAN: Tahap[] = ["perlu_tindakan", "menunggu_pihak_lain", "aktif", "selesai"];

const NADA_TAHAP: Record<Tahap, NadaLencana> = {
  perlu_tindakan: "aksen",
  menunggu_pihak_lain: "tunggu",
  aktif: "sukses",
  selesai: "netral",
};

function teksTahap(k: RingkasanKemitraan): string {
  if (k.tahap === "perlu_tindakan") return "Perlu jawabanmu";
  if (k.tahap === "menunggu_pihak_lain") return "Menunggu";
  return labelStatusKemitraan(k.status, k.pernahAktif);
}

// Daftar kemitraan dikelompokkan menurut giliran: yang perlu dijawab tampil paling atas.
export function DaftarKemitraan({
  daftar,
  dasar,
  kosong,
}: {
  daftar: RingkasanKemitraan[];
  dasar: string;
  kosong: ReactNode;
}) {
  if (daftar.length === 0) return <>{kosong}</>;

  return (
    <div className="grid min-w-0 grid-cols-1 gap-6">
      {URUTAN.map((tahap) => {
        const isi = daftar.filter((k) => k.tahap === tahap);
        if (isi.length === 0) return null;
        return (
          <section key={tahap} className="grid gap-2.5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-redup">
              {JUDUL_TAHAP[tahap]}
              <span className="rounded-full bg-white px-2 py-0.5 text-xs text-tinta ring-1 ring-garis">{isi.length}</span>
            </h2>
            <ul className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
              {isi.map((k) => (
                <li key={k.id}>
                  <Link
                    href={`${dasar}/${k.id}`}
                    className="flex min-h-18 items-center gap-3 rounded-2xl bg-white p-4 shadow-halus transition-shadow hover:shadow-sedang focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen"
                  >
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-aksen-lembut text-aksen-tua">
                      <Ikon nama="dokumen" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-[15px] font-bold">{k.pihakLain.nama}</span>
                      </span>
                      <span className="mt-0.5 block truncate text-[13px] text-redup">
                        {k.jumlahProduk} produk · versi {k.versiTerakhir} · {tanggalPendek(k.diubahPada)}
                      </span>
                      {k.pihakLain.keterangan && (
                        <span className="block truncate text-[13px] text-redup">{k.pihakLain.keterangan}</span>
                      )}
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1.5">
                      <Lencana nada={NADA_TAHAP[k.tahap]}>{teksTahap(k)}</Lencana>
                      <Ikon nama="chevronKanan" ukuran={18} className="text-redup" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
