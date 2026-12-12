"use client";

import { useActionState } from "react";
import { BilahAksi, IsiLangkah } from "@/components/ui/kerangka";
import { Kolom, Masukan, Pilih, PilihanChip, keteranganKolom } from "@/components/ui/kolom";
import { Pesan } from "@/components/ui/pesan";
import { PilihFoto } from "@/components/ui/pilih-foto";
import { PilihLokasi } from "@/components/ui/pilih-lokasi";
import { TombolKirim } from "@/components/ui/tombol-kirim";
import type { StatusForm } from "@/lib/auth/skema";
import {
  JADWAL_SETOR,
  JENIS_TOKO,
  KAPASITAS_RAK,
  KATEGORI_PRODUK,
  LABEL_JADWAL_SETOR,
  LABEL_JENIS_TOKO,
  LABEL_KAPASITAS_RAK,
  LABEL_KATEGORI_PRODUK,
  daftarPilihan,
} from "@/lib/profil/pilihan";
import type { KolomProfilToko } from "@/lib/profil/skema";
import { simpanProfilToko, ubahProfilToko } from "@/server/profil/actions";

const PETUNJUK_KOMISI = "Perkiraan, sebagai informasi untuk UMKM.";

type Props = {
  awal: Partial<Record<KolomProfilToko, string>>;
  adaLokasi: boolean;
  edit?: boolean;
};

export function FormProfilToko({ awal, adaLokasi, edit = false }: Props) {
  const [status, aksi] = useActionState<StatusForm<KolomProfilToko>, FormData>(edit ? ubahProfilToko : simpanProfilToko, {});
  const g = status.galat ?? {};
  const n = status.nilai ?? awal;
  const kategoriTerpilih = n.kategori ? n.kategori.split(",") : [];

  return (
    <form action={aksi} className="flex flex-1 flex-col" noValidate>
      <IsiLangkah>
        <div key={JSON.stringify(n)} className="grid gap-4">
          <Kolom id="nama" label="Nama toko" galat={g.nama}>
            <Masukan
              {...keteranganKolom("nama", g.nama)}
              name="nama"
              autoComplete="organization"
              autoCapitalize="words"
              placeholder="Contoh: Kedai Kopi Sore Teduh"
              defaultValue={n.nama}
              required
            />
          </Kolom>

          <Kolom id="jenis" label="Jenis toko" galat={g.jenis}>
            <Pilih
              {...keteranganKolom("jenis", g.jenis)}
              name="jenis"
              pilihan={daftarPilihan(JENIS_TOKO, LABEL_JENIS_TOKO)}
              defaultValue={n.jenis ?? ""}
              required
            />
          </Kolom>

          <PilihanChip
            nama="kategori"
            label="Kategori yang diterima"
            pilihan={daftarPilihan(KATEGORI_PRODUK, LABEL_KATEGORI_PRODUK)}
            terpilih={kategoriTerpilih}
            galat={g.kategori}
          />

          <div className="grid grid-cols-2 gap-3">
            <Kolom id="komisi" label="Komisi" galat={g.komisi} petunjuk={PETUNJUK_KOMISI}>
              <Masukan
                {...keteranganKolom("komisi", g.komisi, PETUNJUK_KOMISI)}
                name="komisi"
                inputMode="numeric"
                akhiran="%"
                placeholder="20"
                defaultValue={n.komisi}
              />
            </Kolom>
            <Kolom id="jadwalSetor" label="Jadwal setor" galat={g.jadwalSetor}>
              <Pilih
                {...keteranganKolom("jadwalSetor", g.jadwalSetor)}
                name="jadwalSetor"
                pilihan={daftarPilihan(JADWAL_SETOR, LABEL_JADWAL_SETOR)}
                teksKosong="Pilih"
                defaultValue={n.jadwalSetor ?? ""}
              />
            </Kolom>
          </div>

          <Kolom id="kapasitasRak" label="Kapasitas rak" galat={g.kapasitasRak}>
            <Pilih
              {...keteranganKolom("kapasitasRak", g.kapasitasRak)}
              name="kapasitasRak"
              pilihan={daftarPilihan(KAPASITAS_RAK, LABEL_KAPASITAS_RAK)}
              defaultValue={n.kapasitasRak ?? ""}
            />
          </Kolom>

          <Kolom id="alamat" label="Alamat toko" galat={g.alamat}>
            <Masukan
              {...keteranganKolom("alamat", g.alamat)}
              name="alamat"
              autoComplete="street-address"
              placeholder="Jl. Raya Gubeng No. 12"
              defaultValue={n.alamat}
              required
            />
          </Kolom>

          <Kolom
            id="keteranganLokasi"
            label="Keterangan lokasi (opsional)"
            galat={g.keteranganLokasi}
            petunjuk="Bantu UMKM menemukan tokomu, misalnya letaknya di dalam gedung atau dekat patokan."
          >
            <Masukan
              {...keteranganKolom("keteranganLokasi", g.keteranganLokasi, "Bantu UMKM menemukan tokomu, misalnya letaknya di dalam gedung atau dekat patokan.")}
              name="keteranganLokasi"
              maxLength={120}
              placeholder="Contoh: di dalam kampus ISTTS, sebelah kantin"
              defaultValue={n.keteranganLokasi}
            />
          </Kolom>

          <div className="grid grid-cols-2 gap-3">
            <Kolom id="kelurahan" label="Kelurahan" galat={g.kelurahan}>
              <Masukan
                {...keteranganKolom("kelurahan", g.kelurahan)}
                name="kelurahan"
                autoCapitalize="words"
                placeholder="Gubeng"
                defaultValue={n.kelurahan}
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
          judul="Lokasi toko"
          keterangan="Tekan Tandai saat berada di toko. Pin dipakai UMKM untuk menemukan tokomu."
          wajib
          sudahAda={adaLokasi}
          galat={g.lat ?? g.lng}
        />

        <PilihFoto
          nama="foto"
          judul="Foto tampak depan"
          keterangan="Memudahkan UMKM mengenali toko"
          galat={g.foto}
        />

        {status.pesan && <Pesan jenis="galat">{status.pesan}</Pesan>}
      </IsiLangkah>

      {edit ? (
        <div className="px-4 pb-5 lg:px-8">
          <TombolKirim teksProses="Menyimpan…">Simpan profil</TombolKirim>
        </div>
      ) : (
      <BilahAksi>
        <TombolKirim ikon="toko" teksProses="Menyimpan…">
          Mulai menerima titipan
        </TombolKirim>
      </BilahAksi>
      )}
    </form>
  );
}
