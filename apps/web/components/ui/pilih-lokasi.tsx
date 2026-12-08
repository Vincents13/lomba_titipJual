"use client";

import { useState } from "react";
import { Ikon } from "./ikon";
import { gabung, kelasTombol } from "./gaya";

type Titik = { lat: number; lng: number; akurasi: number | null };

type Props = {
  judul: string;
  keterangan: string;
  wajib?: boolean;
  // Lokasi sudah tersimpan di database. Bila pengguna tidak menandai ulang, input dikirim
  // kosong dan fungsi database mempertahankan lokasi lama.
  sudahAda?: boolean;
  galat?: string;
};

const PESAN_GAGAL: Record<number, string> = {
  1: "Izin lokasi ditolak. Izinkan lokasi untuk situs ini di pengaturan browser, lalu coba lagi.",
  2: "Lokasi belum ditemukan. Pastikan GPS menyala, lalu coba lagi.",
  3: "Pencarian lokasi terlalu lama. Coba lagi di tempat yang lebih terbuka.",
};

// Menandai pin dari GPS HP. Hasilnya dikirim lewat input tersembunyi lat/lng.
// Pemilih pin di peta (Leaflet) menyusul dari komponen peta; komponen ini tetap dipakai
// sebagai tombol "pakai lokasi saat ini".
export function PilihLokasi({ judul, keterangan, wajib = false, sudahAda = false, galat }: Props) {
  const [titik, setTitik] = useState<Titik | null>(null);
  const [sedangCari, setSedangCari] = useState(false);
  const [gagal, setGagal] = useState<string | null>(null);

  function cariLokasi() {
    if (!("geolocation" in navigator)) {
      setGagal("Browser ini tidak mendukung lokasi. Coba buka dari Chrome atau Safari terbaru.");
      return;
    }
    setSedangCari(true);
    setGagal(null);
    navigator.geolocation.getCurrentPosition(
      (posisi) => {
        setTitik({
          lat: Number(posisi.coords.latitude.toFixed(6)),
          lng: Number(posisi.coords.longitude.toFixed(6)),
          akurasi: Math.round(posisi.coords.accuracy),
        });
        setSedangCari(false);
      },
      (galatGps) => {
        setGagal(PESAN_GAGAL[galatGps.code] ?? PESAN_GAGAL[2]);
        setSedangCari(false);
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 },
    );
  }

  // Galat dari server tidak relevan lagi setelah pin baru berhasil ditempatkan.
  const pesanGalat = gagal ?? (titik ? undefined : galat);
  const adaPin = titik !== null || sudahAda;

  return (
    <div className="grid gap-1.5">
      <p className="text-sm font-semibold text-tinta">
        {judul}
        {wajib && (
          <span className="text-bahaya" aria-hidden="true">
            {" "}
            *
          </span>
        )}
      </p>
      <div
        className={gabung(
          "flex items-center gap-3 rounded-2xl border bg-white p-3 shadow-halus",
          pesanGalat ? "border-bahaya" : "border-transparent lg:border-garis lg:shadow-none",
        )}
      >
        <span
          className={gabung(
            "flex size-12 shrink-0 items-center justify-center rounded-full",
            adaPin ? "bg-aksen text-white" : "bg-aksen-lembut text-aksen-tua",
          )}
        >
          <Ikon nama="pin" ukuran={22} />
        </span>
        <span className="min-w-0 flex-1" aria-live="polite">
          <span className="block font-semibold text-tinta">
            {adaPin ? "Pin sudah ditempatkan" : "Belum ada pin"}
          </span>
          <span className="block text-[13px] leading-[18px] text-redup">
            {sedangCari
              ? "Mencari lokasi…"
              : titik
                ? `Ketelitian ± ${titik.akurasi ?? "?"} m`
                : sudahAda
                  ? "Lokasi tersimpan sebelumnya"
                  : "Tekan Tandai saat berada di lokasi"}
          </span>
        </span>
        <button
          type="button"
          onClick={cariLokasi}
          disabled={sedangCari}
          className={kelasTombol("teks", false, "shrink-0")}
        >
          {sedangCari ? (
            <Ikon nama="putar" className="animate-spin" />
          ) : adaPin ? (
            "Ubah"
          ) : (
            <>
              <Ikon nama="target" ukuran={18} />
              Tandai
            </>
          )}
        </button>
      </div>
      {pesanGalat ? (
        <p role="alert" className="flex items-start gap-1.5 text-[13px] leading-[18px] font-medium text-bahaya">
          <Ikon nama="peringatan" ukuran={16} className="mt-px shrink-0" />
          {pesanGalat}
        </p>
      ) : (
        <p className="flex items-start gap-1.5 text-[13px] leading-[18px] font-medium text-redup">
          <Ikon nama="pin" ukuran={16} className="mt-px shrink-0" />
          {keterangan}
        </p>
      )}
      <input type="hidden" name="lat" value={titik?.lat ?? ""} />
      <input type="hidden" name="lng" value={titik?.lng ?? ""} />
    </div>
  );
}
