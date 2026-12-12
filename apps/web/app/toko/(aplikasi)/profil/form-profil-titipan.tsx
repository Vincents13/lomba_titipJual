"use client";

import { useActionState, type ReactNode } from "react";
import { gabung, kelasMasukan } from "@/components/ui/gaya";
import { Kolom, Masukan, Pilih, PilihanChip, keteranganKolom } from "@/components/ui/kolom";
import { Pesan } from "@/components/ui/pesan";
import { TombolKirim } from "@/components/ui/tombol-kirim";
import type { StatusForm } from "@/lib/auth/skema";
import {
  JADWAL_SETOR,
  KAPASITAS_RAK,
  KATEGORI_PRODUK,
  LABEL_JADWAL_SETOR,
  LABEL_KAPASITAS_RAK,
  LABEL_KATEGORI_PRODUK,
  LABEL_TIPE_PENGUNJUNG,
  TIPE_PENGUNJUNG,
  daftarPilihan,
} from "@/lib/profil/pilihan";
import type { KolomProfilTitipan } from "@/lib/profil/skema";
import { simpanProfilTitipan } from "@/server/profil/actions";

function Bagian({ judul, children }: { judul: string; children: ReactNode }) {
  return (
    <section className="grid gap-4 rounded-2xl bg-white p-4 shadow-halus lg:p-5">
      <h2 className="text-base font-bold">{judul}</h2>
      {children}
    </section>
  );
}

export function FormProfilTitipan({ awal }: { awal: Partial<Record<KolomProfilTitipan, string>> }) {
  const [status, aksi] = useActionState<StatusForm<KolomProfilTitipan>, FormData>(simpanProfilTitipan, {});
  const g = status.galat ?? {};
  const n = status.nilai ?? awal;

  return (
    <form action={aksi} noValidate className="grid gap-4">
      <div key={JSON.stringify(n)} className="grid gap-4">
        <Bagian judul="Produk yang diterima">
          <PilihanChip
            nama="kategori"
            label="Kategori"
            pilihan={daftarPilihan(KATEGORI_PRODUK, LABEL_KATEGORI_PRODUK)}
            terpilih={n.kategori ? n.kategori.split(",") : []}
            galat={g.kategori}
          />
          <div className="grid grid-cols-2 gap-3">
            <Kolom id="kapasitasRak" label="Kapasitas rak" galat={g.kapasitasRak}>
              <Pilih
                {...keteranganKolom("kapasitasRak", g.kapasitasRak)}
                name="kapasitasRak"
                pilihan={daftarPilihan(KAPASITAS_RAK, LABEL_KAPASITAS_RAK)}
                teksKosong="Pilih"
                defaultValue={n.kapasitasRak ?? ""}
              />
            </Kolom>
            <Kolom id="komisi" label="Komisi" galat={g.komisi} petunjuk="Perkiraan bagian toko.">
              <Masukan
                {...keteranganKolom("komisi", g.komisi, "Perkiraan bagian toko.")}
                name="komisi"
                inputMode="numeric"
                akhiran="%"
                placeholder="20"
                defaultValue={n.komisi}
              />
            </Kolom>
          </div>
        </Bagian>

        <Bagian judul="Jadwal dan pengunjung">
          <Kolom id="jadwalSetor" label="Jadwal setor" galat={g.jadwalSetor}>
            <Pilih
              {...keteranganKolom("jadwalSetor", g.jadwalSetor)}
              name="jadwalSetor"
              pilihan={daftarPilihan(JADWAL_SETOR, LABEL_JADWAL_SETOR)}
              teksKosong="Pilih"
              defaultValue={n.jadwalSetor ?? ""}
            />
          </Kolom>
          <fieldset className="grid gap-1.5" aria-describedby={g.jamBuka ? "jamBuka-galat" : undefined}>
            <legend className="mb-1.5 text-sm font-semibold">Jam buka</legend>
            <div className="flex items-center gap-2">
              <input
                type="time"
                name="jamBuka"
                aria-label="Jam buka"
                defaultValue={n.jamBuka}
                aria-invalid={g.jamBuka ? true : undefined}
                className={gabung(kelasMasukan, "min-w-0 flex-1")}
              />
              <span className="shrink-0 text-sm text-redup">sampai</span>
              <input
                type="time"
                name="jamTutup"
                aria-label="Jam tutup"
                defaultValue={n.jamTutup}
                aria-invalid={g.jamBuka ? true : undefined}
                className={gabung(kelasMasukan, "min-w-0 flex-1")}
              />
            </div>
            {g.jamBuka && (
              <p id="jamBuka-galat" className="text-[13px] font-medium text-bahaya">
                {g.jamBuka}
              </p>
            )}
          </fieldset>
          <PilihanChip
            nama="pengunjung"
            label="Tipe pengunjung"
            pilihan={daftarPilihan(TIPE_PENGUNJUNG, LABEL_TIPE_PENGUNJUNG)}
            terpilih={n.pengunjung ? n.pengunjung.split(",") : []}
            galat={g.pengunjung}
          />
        </Bagian>

        <Bagian judul="Aturan dan deskripsi">
          <Kolom
            id="aturanRetur"
            label="Aturan retur"
            galat={g.aturanRetur}
            petunjuk="Mengisi awal aturan retur di setiap pengajuan baru."
          >
            <textarea
              {...keteranganKolom("aturanRetur", g.aturanRetur, "Mengisi awal aturan retur di setiap pengajuan baru.")}
              name="aturanRetur"
              rows={3}
              maxLength={1000}
              placeholder="Contoh: Barang rusak atau kedaluwarsa dikembalikan dan tidak ditagih."
              defaultValue={n.aturanRetur}
              className={gabung(kelasMasukan, "min-h-24 py-3 leading-6")}
            />
          </Kolom>
          <Kolom id="deskripsi" label="Deskripsi toko (opsional)" galat={g.deskripsi}>
            <textarea
              {...keteranganKolom("deskripsi", g.deskripsi)}
              name="deskripsi"
              rows={3}
              maxLength={1000}
              placeholder="Contoh: Kedai dekat kampus, ramai sore hari."
              defaultValue={n.deskripsi}
              className={gabung(kelasMasukan, "min-h-24 py-3 leading-6")}
            />
          </Kolom>
        </Bagian>
      </div>

      <div className="sticky di-atas-nav z-20 -mx-4 grid gap-2 border-t border-garis bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:static lg:mx-0 lg:flex lg:items-center lg:justify-end lg:gap-4 lg:rounded-2xl lg:border-0 lg:p-4 lg:shadow-halus">
        {status.pesan && <Pesan jenis="galat" className="lg:flex-1">{status.pesan}</Pesan>}
        {status.berhasil && !status.pesan && (
          <Pesan jenis="sukses" className="lg:flex-1">Profil tersimpan.</Pesan>
        )}
        <div className="lg:w-56">
          <TombolKirim ikon="centang" teksProses="Menyimpan…">
            Simpan profil
          </TombolKirim>
        </div>
      </div>
    </form>
  );
}
