"use client";

import { useState } from "react";
import { Ikon } from "./ikon";
import { gabung, kelasTombol } from "./gaya";
import { Peta, type Koordinat } from "../peta/peta";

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

// GPS dan pin manual memakai input tersembunyi lat/lng yang sama.
export function PilihLokasi({ judul, keterangan, wajib = false, sudahAda = false, galat }: Props) {
  const [titik, setTitik] = useState<Titik | null>(null);
  const [sedangCari, setSedangCari] = useState(false);
  const [gagal, setGagal] = useState<string | null>(null);

  const [bukaPeta, setBukaPeta] = useState(false);
  const [latManual, setLatManual] = useState("");
  const [lngManual, setLngManual] = useState("");
  const [galatManual, setGalatManual] = useState("");

  function pilihPin(posisi: Koordinat) {
    const lat = Number(posisi.lat.toFixed(6));
    const lng = Number(posisi.lng.toFixed(6));
    setTitik({ lat, lng, akurasi: null });
    setLatManual(String(lat));
    setLngManual(String(lng));
    setGagal(null);
    setGalatManual("");
  }

  function simpanManual() {
    const lat = Number(latManual);
    const lng = Number(lngManual);
    if (!latManual.trim() || !lngManual.trim() || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      setGalatManual("Masukkan lintang -90 sampai 90 dan bujur -180 sampai 180.");
      return;
    }
    pilihPin({ lat, lng });
  }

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
        setLatManual(String(Number(posisi.coords.latitude.toFixed(6))));
        setLngManual(String(Number(posisi.coords.longitude.toFixed(6))));
        setGalatManual("");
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
                ? titik.akurasi === null ? "Pin dipilih manual" : `Ketelitian ± ${titik.akurasi} m`
                : sudahAda
                  ? "Lokasi tersimpan sebelumnya"
                  : "Gunakan GPS atau pilih pin pada peta"}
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
            "GPS"
          ) : (
            <>
              <Ikon nama="target" ukuran={18} />
              Tandai
            </>
          )}
        </button>
      </div>
      <button type="button" className={kelasTombol("garis", true)} aria-expanded={bukaPeta} onClick={() => setBukaPeta((v) => !v)}>
        {bukaPeta ? "Tutup peta" : "Pilih lokasi di peta"}
      </button>
      {bukaPeta && (
        <div className="grid gap-3 rounded-xl border border-garis bg-white p-3">
          <p className="text-sm text-redup">Ketuk peta atau geser pin. Pusat awal Surabaya hanya panduan, bukan lokasi tersimpan.</p>
          <Peta pusat={titik ?? { lat: -7.257472, lng: 112.752088 }} pilihan={titik} onPilih={sedangCari ? undefined : pilihPin} />
          <div className="grid grid-cols-2 gap-2">
            <label className="grid gap-1 text-sm">Lintang<input className="min-w-0 rounded-lg border border-garis p-2" inputMode="decimal" value={latManual} onChange={(e) => setLatManual(e.target.value)} /></label>
            <label className="grid gap-1 text-sm">Bujur<input className="min-w-0 rounded-lg border border-garis p-2" inputMode="decimal" value={lngManual} onChange={(e) => setLngManual(e.target.value)} /></label>
          </div>
          <button type="button" disabled={sedangCari} className={kelasTombol("garis", true)} onClick={simpanManual}>Gunakan koordinat</button>
          {galatManual && <p role="alert" className="text-sm text-bahaya">{galatManual}</p>}
          {titik && <p className="text-xs text-redup">Pin terpilih: {titik.lat}, {titik.lng}. Lokasi disimpan saat form dikirim.</p>}
        </div>
      )}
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
