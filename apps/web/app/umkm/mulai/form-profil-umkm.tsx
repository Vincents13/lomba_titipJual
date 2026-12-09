"use client";

import { useActionState } from "react";
import { BilahAksi, IsiLangkah } from "@/components/ui/kerangka";
import { Kolom, Masukan, Pilih, keteranganKolom } from "@/components/ui/kolom";
import { Pesan } from "@/components/ui/pesan";
import { PilihLokasi } from "@/components/ui/pilih-lokasi";
import { TombolKirim } from "@/components/ui/tombol-kirim";
import type { StatusForm } from "@/lib/auth/skema";
import {
  LABEL_LAMA_USAHA,
  LABEL_RENTANG_OMZET,
  LAMA_USAHA,
  RENTANG_OMZET,
  daftarPilihan,
} from "@/lib/profil/pilihan";
import type { KolomProfilUmkm } from "@/lib/profil/skema";
import { simpanProfilUmkm, ubahProfilUmkm } from "@/server/profil/actions";

const PETUNJUK_OMZET = "Hanya kamu yang bisa melihat ini.";

type Props = {
  awal: Partial<Record<KolomProfilUmkm, string>>;
  adaLokasi: boolean;
  edit?: boolean;
};

export function FormProfilUmkm({ awal, adaLokasi, edit = false }: Props) {
  const [status, aksi] = useActionState<StatusForm<KolomProfilUmkm>, FormData>(edit ? ubahProfilUmkm : simpanProfilUmkm, {});
  const g = status.galat ?? {};
  const n = status.nilai ?? awal;

  return (
    <form action={aksi} className="flex flex-1 flex-col" noValidate>
      <IsiLangkah>
        <div key={JSON.stringify(n)} className="grid gap-4">
          <Kolom id="namaUsaha" label="Nama usaha" galat={g.namaUsaha}>
            <Masukan
              {...keteranganKolom("namaUsaha", g.namaUsaha)}
              name="namaUsaha"
              autoComplete="organization"
              autoCapitalize="words"
              placeholder="Contoh: Dapur Bu Sri"
              defaultValue={n.namaUsaha}
              required
            />
          </Kolom>

          <Kolom id="lamaUsaha" label="Lama usaha" galat={g.lamaUsaha}>
            <Pilih
              {...keteranganKolom("lamaUsaha", g.lamaUsaha)}
              name="lamaUsaha"
              pilihan={daftarPilihan(LAMA_USAHA, LABEL_LAMA_USAHA)}
              defaultValue={n.lamaUsaha ?? ""}
              required
            />
          </Kolom>

          <Kolom
            id="rentangOmzet"
            label="Rentang omzet per bulan"
            galat={g.rentangOmzet}
            petunjuk={PETUNJUK_OMZET}
          >
            <Pilih
              {...keteranganKolom("rentangOmzet", g.rentangOmzet, PETUNJUK_OMZET)}
              name="rentangOmzet"
              pilihan={daftarPilihan(RENTANG_OMZET, LABEL_RENTANG_OMZET)}
              defaultValue={n.rentangOmzet ?? ""}
              required
            />
          </Kolom>

          <div className="grid grid-cols-2 gap-3">
            <Kolom id="kelurahan" label="Kelurahan" galat={g.kelurahan}>
              <Masukan
                {...keteranganKolom("kelurahan", g.kelurahan)}
                name="kelurahan"
                autoCapitalize="words"
                placeholder="Rungkut"
                defaultValue={n.kelurahan}
                required
              />
            </Kolom>
            <Kolom id="kota" label="Kota" galat={g.kota}>
              <Masukan
                {...keteranganKolom("kota", g.kota)}
                name="kota"
                autoComplete="address-level2"
                autoCapitalize="words"
                placeholder="Surabaya"
                defaultValue={n.kota}
                required
              />
            </Kolom>
          </div>
        </div>

        <PilihLokasi
          judul="Lokasi usaha"
          keterangan="Yang tampil ke toko hanya kelurahan. Titik ini dipakai untuk mencari toko di sekitarmu."
          sudahAda={adaLokasi}
          galat={g.lat ?? g.lng}
        />

        {status.pesan && <Pesan jenis="galat">{status.pesan}</Pesan>}
      </IsiLangkah>

      {edit ? (
        <div className="px-4 pb-5 lg:px-8">
          <TombolKirim teksProses="Menyimpan…">Simpan profil</TombolKirim>
        </div>
      ) : (
      <BilahAksi>
        <TombolKirim ikon="panahKanan" teksProses="Menyimpan…">
          Lanjut ke produk
        </TombolKirim>
      </BilahAksi>
      )}
    </form>
  );
}
