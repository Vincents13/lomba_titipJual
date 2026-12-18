import { FormTanganiLaporan } from "@/components/admin/form-admin";
import { Kartu } from "@/components/ui/kartu";
import { LencanaStatus } from "@/components/ui/lencana-status";
import { LABEL_ALASAN_LAPORAN } from "@/lib/admin/laporan";
import { normalisasiNoWa } from "@/lib/format/angka";
import { tanggalJam } from "@/lib/format/tanggal";
import { antreanLaporan, type InfoAkun } from "@/server/admin/queries";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Laporan pengguna · Panel admin · TitipJual" };

function Akun({ label, akun }: { label: string; akun: InfoAkun }) {
  return (
    <div className="grid gap-0.5 text-sm">
      <span className="text-redup">{label}</span>
      <span className="font-bold break-words">
        {akun.usaha}{" "}
        <span className="font-normal text-redup">
          ({akun.peran === "toko" ? "Toko" : "UMKM"} · {akun.nama})
        </span>
      </span>
      {akun.noWa && (
        <a
          href={`https://wa.me/${normalisasiNoWa(akun.noWa)}`}
          target="_blank"
          rel="noreferrer"
          className="w-fit font-semibold text-aksen-tua underline"
        >
          WA {akun.noWa}
        </a>
      )}
    </div>
  );
}

export default async function LaporanAdmin() {
  const { baru, selesai } = await antreanLaporan();

  return (
    <>
      <header className="grid gap-1">
        <h1 className="text-2xl font-bold">Laporan profil</h1>
        <p className="text-sm text-redup">
          Pihak yang dilaporkan tidak pernah tahu siapa pelapornya. Periksa lewat WA sebelum mencabut lencana.
        </p>
      </header>

      <section className="grid gap-3">
        <h2 className="font-bold">Baru ({baru.length})</h2>
        {baru.length === 0 && <Kartu className="text-sm text-redup">Tidak ada laporan baru.</Kartu>}
        {baru.map((l) => (
          <Kartu key={l.id} className="grid items-start gap-3 md:grid-cols-[1fr_minmax(0,280px)]">
            <div className="grid content-start gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <LencanaStatus jenis="bahaya" ikon="peringatan">
                  {LABEL_ALASAN_LAPORAN[l.alasan]}
                </LencanaStatus>
                {l.laporanTerbukaLain > 0 && (
                  <LencanaStatus jenis="tunggu">+{l.laporanTerbukaLain} laporan lain untuk profil ini</LencanaStatus>
                )}
              </div>
              {l.catatan && <p className="rounded-xl bg-krem p-3 text-sm break-words">“{l.catatan}”</p>}
              <Akun label="Dilaporkan" akun={l.terlapor} />
              <Akun label="Pelapor" akun={l.pelapor} />
              <span className="text-xs text-redup">{tanggalJam(l.dibuatPada)}</span>
            </div>
            <FormTanganiLaporan id={l.id} />
          </Kartu>
        ))}
      </section>

      {selesai.length > 0 && (
        <section className="grid gap-3">
          <h2 className="font-bold">Sudah ditangani</h2>
          <Kartu>
            <ul className="divide-y divide-garis text-sm">
              {selesai.map((l) => (
                <li key={l.id} className="grid gap-1 py-2">
                  <span className="flex flex-wrap items-center gap-2">
                    <b className="break-words">{l.terlapor.usaha}</b>
                    <span className="text-redup">{LABEL_ALASAN_LAPORAN[l.alasan]}</span>
                    <LencanaStatus jenis={l.status === "ditindaklanjuti" ? "sukses" : "netral"}>
                      {l.status === "ditindaklanjuti" ? "Ditindaklanjuti" : "Diabaikan"}
                    </LencanaStatus>
                  </span>
                  {l.catatanAdmin && <span className="text-redup">{l.catatanAdmin}</span>}
                  {l.ditanganiPada && <span className="text-xs text-redup">{tanggalJam(l.ditanganiPada)}</span>}
                </li>
              ))}
            </ul>
          </Kartu>
        </section>
      )}
    </>
  );
}
