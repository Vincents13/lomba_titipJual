"use client";

import { useActionState, useRef, useState } from "react";
import { BilahAksi, IsiLangkah } from "@/components/ui/kerangka";
import { Kolom, Masukan, Pilih, PilihanChip, keteranganKolom } from "@/components/ui/kolom";
import { Pesan } from "@/components/ui/pesan";
import { PilihBanyakFoto } from "@/components/ui/pilih-banyak-foto";
import { PilihFoto } from "@/components/ui/pilih-foto";
import { PilihLokasi } from "@/components/ui/pilih-lokasi";
import { TombolKirim } from "@/components/ui/tombol-kirim";
import type { StatusForm } from "@/lib/auth/skema";
import {
  JENIS_TOKO,
  KAPASITAS_RAK,
  KATEGORI_PRODUK,
  LABEL_JENIS_TOKO,
  LABEL_KAPASITAS_RAK,
  LABEL_KATEGORI_PRODUK,
  daftarPilihan,
} from "@/lib/profil/pilihan";
import type { KolomProfilToko } from "@/lib/profil/skema";
import { hargaSetorMaks } from "@/lib/titip/aturan";
import { rupiah } from "@/lib/format/angka";
import { cariWilayah } from "@/lib/profil/wilayah";
import { simpanProfilToko, ubahProfilToko } from "@/server/profil/actions";

type Props = {
  awal: Partial<Record<KolomProfilToko, string>>;
  adaLokasi: boolean;
  titikAwal?: { lat: number; lng: number } | null;
  edit?: boolean;
};

// Profil toko (onboarding dan ubah). Urutan ditetapkan pemilik (16 Des): nama toko, jenis, komisi,
// kategori, kapasitas rak, lokasi (alamat, kelurahan, dan kota terisi otomatis dari pin), lalu foto.
// Lama titip dan jadwal bayar ditentukan UMKM saat titip pertama, bukan di sini.
export function FormProfilToko({ awal, adaLokasi, titikAwal = null, edit = false }: Props) {
  const [status, aksi] = useActionState<StatusForm<KolomProfilToko>, FormData>(edit ? ubahProfilToko : simpanProfilToko, {});
  const g = status.galat ?? {};
  const n = status.nilai ?? awal;
  const kategoriTerpilih = n.kategori ? n.kategori.split(",") : [];

  const [alamat, setAlamat] = useState(n.alamat ?? "");
  const [kelurahan, setKelurahan] = useState(n.kelurahan ?? "");
  const [kota, setKota] = useState(n.kota ?? "");
  const [komisi, setKomisi] = useState(Number(n.komisi ?? 20) || 0);
  const [cari, setCari] = useState<"diam" | "cari" | "gagal" | "ok">("diam");
  const batal = useRef<AbortController | null>(null);

  async function isiWilayah(t: { lat: number; lng: number }) {
    batal.current?.abort();
    const c = new AbortController();
    batal.current = c;
    setCari("cari");
    const w = await cariWilayah(t.lat, t.lng, c.signal);
    if (c.signal.aborted) return;
    if (!w) return setCari("gagal");
    if (w.jalan) setAlamat(w.jalan);
    if (w.kelurahan) setKelurahan(w.kelurahan);
    if (w.kota) setKota(w.kota);
    setCari("ok");
  }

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

          <Kolom id="komisi" label="Komisi minimal untuk toko" galat={g.komisi}
            petunjuk={`Bagian paling kecil yang kamu mau. Contoh: produk dijual ${rupiah(10000)} hanya bisa dititip bila harga setornya paling tinggi ${rupiah(hargaSetorMaks(10000, komisi))}.`}>
            <Masukan
              {...keteranganKolom("komisi", g.komisi)}
              name="komisi"
              inputMode="numeric"
              akhiran="%"
              placeholder="20"
              value={String(komisi)}
              onChange={(e) => setKomisi(Math.min(90, Number(e.currentTarget.value.replace(/\D/g, "") || 0)))}
            />
          </Kolom>

          <PilihanChip
            nama="kategori"
            label="Kategori yang diterima"
            pilihan={daftarPilihan(KATEGORI_PRODUK, LABEL_KATEGORI_PRODUK)}
            terpilih={kategoriTerpilih}
            galat={g.kategori}
          />

          <Kolom id="kapasitasRak" label="Kapasitas rak titipan" galat={g.kapasitasRak}>
            <Pilih
              {...keteranganKolom("kapasitasRak", g.kapasitasRak)}
              name="kapasitasRak"
              pilihan={daftarPilihan(KAPASITAS_RAK, LABEL_KAPASITAS_RAK)}
              defaultValue={n.kapasitasRak ?? ""}
            />
          </Kolom>
        </div>

        <PilihLokasi
          judul="Lokasi toko"
          keterangan="Pin dipakai UMKM untuk menemukan dan mengunjungi tokomu."
          wajib
          sudahAda={adaLokasi}
          awal={titikAwal}
          galat={g.lat ?? g.lng}
          onPilih={isiWilayah}
        />
        {cari !== "diam" && (
          <p role="status" className="-mt-2 text-[13px] text-redup">
            {cari === "cari" ? "Mencari alamat dari pin…" : cari === "ok" ? "Alamat terisi dari peta (data © OpenStreetMap). Periksa lagi bila kurang tepat." : "Alamat belum ditemukan. Isi manual."}
          </p>
        )}

        <div className="grid gap-4">
          <Kolom id="alamat" label="Alamat toko" galat={g.alamat}>
            <Masukan
              {...keteranganKolom("alamat", g.alamat)}
              name="alamat"
              autoComplete="street-address"
              placeholder="Jl. Raya Gubeng No. 12"
              value={alamat}
              onChange={(e) => setAlamat(e.currentTarget.value)}
              required
            />
          </Kolom>
          <div className="grid grid-cols-2 gap-3">
            <Kolom id="kelurahan" label="Kelurahan" galat={g.kelurahan}>
              <Masukan
                {...keteranganKolom("kelurahan", g.kelurahan)}
                name="kelurahan"
                autoCapitalize="words"
                placeholder="Gubeng"
                value={kelurahan}
                onChange={(e) => setKelurahan(e.currentTarget.value)}
              />
            </Kolom>
            <Kolom id="kota" label="Kota" galat={g.kota}>
              <Masukan
                {...keteranganKolom("kota", g.kota)}
                name="kota"
                autoComplete="address-level2"
                autoCapitalize="words"
                placeholder="Surabaya"
                value={kota}
                onChange={(e) => setKota(e.currentTarget.value)}
                required
              />
            </Kolom>
          </div>
          <Kolom
            id="keteranganLokasi"
            label="Patokan (opsional)"
            galat={g.keteranganLokasi}
            petunjuk="Misalnya di dalam gedung atau dekat patokan tertentu."
          >
            <Masukan
              {...keteranganKolom("keteranganLokasi", g.keteranganLokasi, "Misalnya di dalam gedung atau dekat patokan tertentu.")}
              name="keteranganLokasi"
              maxLength={120}
              placeholder="Contoh: di dalam kampus ISTTS, sebelah kantin"
              defaultValue={n.keteranganLokasi}
            />
          </Kolom>
        </div>

        {edit ? (
          <PilihFoto nama="foto" judul="Ganti foto utama" keterangan="Foto tambahan diatur di bagian Foto toko di bawah." galat={g.foto} />
        ) : (
          <PilihBanyakFoto nama="foto" judul="Foto toko" keterangan="Foto tampak depan, rak, dan suasana toko. Foto pertama menjadi foto utama." galat={g.foto} />
        )}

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
