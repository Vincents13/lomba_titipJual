import { FormCabutVerifikasi, FormKeputusanVerifikasi } from "@/components/admin/form-admin";
import { Kartu } from "@/components/ui/kartu";
import { LencanaStatus } from "@/components/ui/lencana-status";
import { normalisasiNoWa } from "@/lib/format/angka";
import { tanggalJam, tanggalPendek } from "@/lib/format/tanggal";
import { antreanVerifikasi, type InfoAkun } from "@/server/admin/queries";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Verifikasi · Panel admin · TitipJual" };

function NamaAkun({ akun }: { akun: InfoAkun }) {
  return (
    <span className="grid gap-0.5">
      <span className="font-bold break-words">{akun.usaha}</span>
      <span className="text-sm text-redup">
        {akun.nama} · {akun.peran === "toko" ? "Toko" : akun.peran === "umkm" ? "UMKM" : "Tanpa peran"}
      </span>
    </span>
  );
}

export default async function VerifikasiAdmin() {
  const { menunggu, riwayat, terverifikasi } = await antreanVerifikasi();

  return (
    <>
      <header className="grid gap-1">
        <h1 className="text-2xl font-bold">Verifikasi akun</h1>
        <p className="text-sm text-redup">
          Cocokkan NIK dan nama yang diketik dengan foto KTP serta nama akun, hubungi nomor WA, dan pastikan alamatnya ada. Foto KTP dihapus otomatis
          begitu kamu memutuskan.
        </p>
      </header>

      <section className="grid gap-3">
        <h2 className="font-bold">Menunggu ({menunggu.length})</h2>
        {menunggu.length === 0 && <Kartu className="text-sm text-redup">Tidak ada permintaan yang menunggu.</Kartu>}
        {menunggu.map((v) => (
          <Kartu key={v.id} className="grid items-start gap-4 md:grid-cols-[1fr_minmax(0,280px)]">
            <div className="grid content-start gap-3">
              <NamaAkun akun={v.akun} />
              <dl className="grid gap-2 text-sm">
                <div>
                  <dt className="text-redup">Nomor WhatsApp</dt>
                  <dd>
                    <a
                      href={`https://wa.me/${normalisasiNoWa(v.noWa)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-aksen-tua underline"
                    >
                      {v.noWa}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt className="text-redup">Alamat</dt>
                  <dd className="font-semibold break-words">{v.alamat}</dd>
                </div>
                <div>
                  <dt className="text-redup">Nama sesuai KTP</dt>
                  <dd className="font-semibold break-words">{v.namaKtp ?? "-"}</dd>
                </div>
                <div>
                  <dt className="text-redup">NIK (cocokkan dengan foto)</dt>
                  <dd className="font-semibold tracking-wider tabular-nums">{v.nik ?? "-"}</dd>
                </div>
                <div>
                  <dt className="text-redup">Diajukan</dt>
                  <dd>{tanggalJam(v.diajukanPada)}</dd>
                </div>
              </dl>
              {v.urlKtp ? (
                <a href={v.urlKtp} target="_blank" rel="noreferrer" className="block w-fit">
                  {/* URL bertanda tangan sementara dari bucket privat; next/image tidak dipakai agar tidak di-cache. */}
                  <img
                    src={v.urlKtp}
                    alt={`Foto KTP ${v.akun.nama}`}
                    className="max-h-64 w-full max-w-md rounded-xl border border-garis object-contain"
                    referrerPolicy="no-referrer"
                  />
                  <span className="text-xs text-redup">Ketuk untuk memperbesar · tautan berlaku 10 menit</span>
                </a>
              ) : (
                <p className="text-sm text-bahaya">Foto KTP tidak ditemukan. Tolak dan minta pengguna mengunggah ulang.</p>
              )}
            </div>
            <FormKeputusanVerifikasi id={v.id} />
          </Kartu>
        ))}
      </section>

      <section className="grid gap-3">
        <h2 className="font-bold">Akun terverifikasi ({terverifikasi.length})</h2>
        <Kartu>
          {terverifikasi.length === 0 ? (
            <p className="text-sm text-redup">Belum ada akun terverifikasi.</p>
          ) : (
            <ul className="divide-y divide-garis">
              {terverifikasi.map((t) => (
                <li key={t.akun.id} className="grid gap-1 py-2">
                  <NamaAkun akun={t.akun} />
                  <span className="text-xs text-redup">Sejak {tanggalPendek(t.sejak)}</span>
                  <FormCabutVerifikasi penggunaId={t.akun.id} />
                </li>
              ))}
            </ul>
          )}
        </Kartu>
      </section>

      {riwayat.length > 0 && (
        <section className="grid gap-3">
          <h2 className="font-bold">Keputusan terakhir</h2>
          <Kartu>
            <ul className="divide-y divide-garis text-sm">
              {riwayat.map((r) => (
                <li key={r.id} className="grid gap-1 py-2">
                  <span className="flex flex-wrap items-center gap-2">
                    <b className="break-words">{r.akun.usaha}</b>
                    <LencanaStatus jenis={r.status === "disetujui" ? "sukses" : "bahaya"}>
                      {r.status === "disetujui" ? "Disetujui" : "Ditolak"}
                    </LencanaStatus>
                  </span>
                  {r.alasanTolak && <span className="text-redup">{r.alasanTolak}</span>}
                  {r.diputuskanPada && <span className="text-xs text-redup">{tanggalJam(r.diputuskanPada)}</span>}
                </li>
              ))}
            </ul>
          </Kartu>
        </section>
      )}
    </>
  );
}
