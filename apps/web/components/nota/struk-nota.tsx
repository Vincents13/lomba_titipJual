import type { ReactNode } from "react";
import { Kartu } from "@/components/ui/kartu";
import { Ikon } from "@/components/ui/ikon";
import { rupiah } from "@/lib/format/angka";
import { tanggalJam, tanggalPendek } from "@/lib/format/tanggal";
import { bagianToko } from "@/lib/kemitraan/format";
import type { StatusLokasi } from "@/lib/nota";
import type { DetailNota, PeranNota } from "@/server/nota/queries";
import { LencanaNota } from "./lencana-nota";

const formatAngka = new Intl.NumberFormat("id-ID");

const LABEL_LOKASI: Record<StatusLokasi, string> = {
  sesuai: "Sesuai lokasi toko",
  di_luar_area: "Di luar area toko",
  tidak_tersedia: "Lokasi tidak tersedia",
};

function Baris({ label, children, tebal }: { label: string; children: ReactNode; tebal?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-redup">{label}</dt>
      <dd className={tebal ? "text-right font-bold tabular-nums" : "text-right font-semibold tabular-nums"}>
        {children}
      </dd>
    </div>
  );
}

// Bagian DetailNota yang ditampilkan struk. Halaman tautan publik membangunnya dari
// lihat_tautan_nota (tanpa lokasi, catatan, dan waktu lunas).
export type DataStruk = Pick<
  DetailNota,
  | "nomor"
  | "dihitungPada"
  | "versi"
  | "namaToko"
  | "namaUmkm"
  | "baris"
  | "total"
  | "statusTampil"
  | "jatuhTempo"
  | "lunasPada"
  | "statusLokasi"
  | "catatan"
>;

// Struk nota setoran (frame 07). Tidak bergantung peran: dipakai UMKM, toko, dan halaman tautan.
export function StrukNota({ nota, peran }: { nota: DataStruk; peran: PeranNota }) {
  const banyakProduk = nota.baris.length > 1;

  return (
    <Kartu className="grid gap-4 lg:p-6 print:bg-white print:px-0 print:text-black print:shadow-none print:**:text-black">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[13px] text-redup">Nota kunjungan</p>
          <p className="text-lg font-bold">{nota.nomor}</p>
          <p className="text-sm text-redup">{tanggalPendek(nota.dihitungPada)}</p>
          {nota.versi > 1 && <p className="text-[13px] text-redup">Versi {nota.versi} · direvisi</p>}
        </div>
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-aksen-lembut text-aksen-tua">
          <Ikon nama="nota" />
        </span>
      </div>

      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-krem px-3 py-2.5 text-sm">
        <span>
          Dari <span className="font-semibold">{nota.namaToko}</span>
        </span>
        <Ikon nama="panahKanan" ukuran={16} className="text-redup" />
        <span>
          Untuk <span className="font-semibold">{nota.namaUmkm}</span>
        </span>
      </p>

      {nota.baris.map((b) => {
        const komisi = bagianToko(b.hargaJual, b.hargaSetor);
        return (
          <section
            key={`${b.produkId}:${b.hargaJual}:${b.hargaSetor}`}
            className="grid gap-2 border-t border-garis pt-3 print:break-inside-avoid"
          >
            {banyakProduk && <h2 className="text-base font-bold">{b.nama}</h2>}
            <dl className="grid gap-1.5 text-sm">
              {/* Keputusan 16 Des: Di rak, Laku, lalu Masih di rak / Dibawa pulang bila ada. Retur hanya
                  ada pada data lama (isian tidak layak jual dihapus 15 Des). */}
              <Baris label="Di rak">
                {formatAngka.format(b.dititip)} {b.satuan}
              </Baris>
              <Baris label="Laku" tebal>
                {formatAngka.format(b.terjual)} {b.satuan}
              </Baris>
              {b.sisa > 0 && (
                <Baris label="Masih di rak">
                  {formatAngka.format(b.sisa)} {b.satuan}
                </Baris>
              )}
              {b.ditarik > 0 && (
                <Baris label="Dibawa pulang">
                  {formatAngka.format(b.ditarik)} {b.satuan}
                </Baris>
              )}
              {b.retur > 0 && (
                <Baris label="Dibuang (data lama)">
                  {formatAngka.format(b.retur)} {b.satuan}
                </Baris>
              )}
              <Baris label="Harga jual">{rupiah(b.hargaJual)}</Baris>
              <Baris label="Komisi toko">
                {komisi.persen}% (−{rupiah(komisi.selisih)}/{b.satuan})
              </Baris>
              <Baris label="UMKM terima">
                {rupiah(b.hargaSetor)}/{b.satuan}
              </Baris>
              {banyakProduk && (
                <Baris label="Subtotal" tebal>
                  {rupiah(b.subtotal)}
                </Baris>
              )}
            </dl>
          </section>
        );
      })}

      <div className="border-t-2 border-tinta pt-2 print:break-inside-avoid">
        <p className="text-sm text-redup">Total setoran</p>
        <p className="text-[32px] leading-10 font-extrabold tabular-nums">{rupiah(nota.total)}</p>
      </div>

      <div className="grid gap-1.5 text-sm print:break-inside-avoid">
        <LencanaNota status={nota.statusTampil} peran={peran} />
        {/* jatuh_tempo hanya terisi saat toko mengonfirmasi. */}
        {nota.jatuhTempo && (
          <p className="text-redup">Jatuh tempo {tanggalPendek(nota.jatuhTempo)}</p>
        )}
        {nota.lunasPada && <p className="text-redup">Lunas {tanggalJam(nota.lunasPada)}</p>}
        {nota.statusLokasi && (
          <p className="flex items-center gap-1.5 text-redup">
            <Ikon nama="pin" ukuran={16} className="shrink-0" />
            {LABEL_LOKASI[nota.statusLokasi]}
          </p>
        )}
        {nota.catatan && (
          <p className="rounded-xl bg-krem px-3 py-2.5 text-tinta">
            <span className="block text-[13px] font-semibold text-redup">Catatan kunjungan</span>
            {nota.catatan}
          </p>
        )}
      </div>
    </Kartu>
  );
}
