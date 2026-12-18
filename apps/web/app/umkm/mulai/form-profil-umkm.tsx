"use client";

import { useActionState, useRef, useState } from "react";
import { BilahAksi, IsiLangkah } from "@/components/ui/kerangka";
import { Kolom, Masukan, keteranganKolom } from "@/components/ui/kolom";
import { Pesan } from "@/components/ui/pesan";
import { PilihLokasi } from "@/components/ui/pilih-lokasi";
import { TombolKirim } from "@/components/ui/tombol-kirim";
import type { StatusForm } from "@/lib/auth/skema";
import { cariWilayah } from "@/lib/profil/wilayah";
import type { KolomProfilUmkm } from "@/lib/profil/skema";
import { simpanProfilUmkm, ubahProfilUmkm } from "@/server/profil/actions";

type Props = {
  awal: Partial<Record<KolomProfilUmkm, string>>;
  adaLokasi: boolean;
  titikAwal?: { lat: number; lng: number } | null;
  edit?: boolean;
};

export function FormProfilUmkm({ awal, adaLokasi, titikAwal = null, edit = false }: Props) {
  const [status, aksi] = useActionState<StatusForm<KolomProfilUmkm>, FormData>(edit ? ubahProfilUmkm : simpanProfilUmkm, {});
  const g = status.galat ?? {};
  const n = status.nilai ?? awal;
  // Nama usaha dulu, lalu pin di peta; alamat, kelurahan, dan kota terisi otomatis (bisa diubah manual).
  const [alamat, setAlamat] = useState(n.alamat ?? "");
  const [kelurahan, setKelurahan] = useState(n.kelurahan ?? "");
  const [kota, setKota] = useState(n.kota ?? "");
  const [cariAlamat, setCariAlamat] = useState<"diam" | "cari" | "gagal" | "ok">("diam");
  const batal = useRef<AbortController | null>(null);

  async function isiWilayah(t: { lat: number; lng: number }) {
    batal.current?.abort();
    const c = new AbortController();
    batal.current = c;
    setCariAlamat("cari");
    const w = await cariWilayah(t.lat, t.lng, c.signal);
    if (c.signal.aborted) return;
    if (!w) return setCariAlamat("gagal");
    if (w.jalan) setAlamat(w.jalan);
    if (w.kelurahan) setKelurahan(w.kelurahan);
    if (w.kota) setKota(w.kota);
    setCariAlamat("ok");
  }

  return (
    <form action={aksi} className="flex flex-1 flex-col" noValidate>
      <IsiLangkah>
        <div className="grid gap-4">
          {/* Hanya nama usaha yang dibuat ulang saat form gagal dikirim. Peta sengaja di luar key
              agar pin yang sudah digeser tidak kembali ke GPS dan alamat tidak tertimpa. */}
          <Kolom key={JSON.stringify(n)} id="namaUsaha" label="Nama usaha" galat={g.namaUsaha}>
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

          <PilihLokasi
            judul="Lokasi usaha"
            keterangan="Alamat, kelurahan, dan kota terisi otomatis dari pin. Yang tampil ke toko hanya kelurahan."
            sudahAda={adaLokasi}
            awal={titikAwal}
            galat={g.lat ?? g.lng}
            onPilih={isiWilayah}
          />

          {cariAlamat !== "diam" && (
            <p role="status" className="text-[13px] text-redup">
              {cariAlamat === "cari" ? "Mencari alamat dari pin…" : cariAlamat === "ok" ? "Terisi dari peta (data © OpenStreetMap). Periksa lagi dan lengkapi nomor rumah bila belum ada." : "Alamat belum ditemukan. Isi manual."}
            </p>
          )}
          <Kolom id="alamat" label="Alamat lengkap" galat={g.alamat}
            petunjuk="Nama jalan dan nomor, misalnya Jl. Rungkut Asri Tengah No. 12. Hanya kamu dan admin verifikasi yang melihatnya.">
            <Masukan
              {...keteranganKolom("alamat", g.alamat)}
              name="alamat"
              autoComplete="street-address"
              autoCapitalize="words"
              placeholder="Jl. … No. …"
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
                placeholder="Rungkut"
                value={kelurahan}
                onChange={(e) => setKelurahan(e.currentTarget.value)}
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
                value={kota}
                onChange={(e) => setKota(e.currentTarget.value)}
                required
              />
            </Kolom>
          </div>
        </div>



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
