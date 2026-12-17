"use client";

import { useEffect, useRef, useState } from "react";
import { Ikon } from "./ikon";
import { gabung } from "./gaya";
import { Peta, type Koordinat } from "../peta/peta";

type Titik = { lat: number; lng: number; akurasi: number | null };

type Props = {
  judul: string;
  keterangan: string;
  wajib?: boolean;
  // Lokasi sudah tersimpan di database. Bila pengguna tidak memindahkan pin, input dikirim
  // kosong dan fungsi database mempertahankan lokasi lama.
  sudahAda?: boolean;
  // Titik tersimpan (mode ubah), ditampilkan sebagai pin awal tanpa ikut dikirim.
  awal?: Koordinat | null;
  galat?: string;
  // Dipanggil setiap titik dipilih (GPS atau pin), misalnya untuk mengisi kelurahan dan kota.
  onPilih?: (titik: { lat: number; lng: number }) => void;
  // false: GPS tidak dicari otomatis (misalnya pin toko mandiri yang dicatat dari rumah).
  otomatis?: boolean;
};

const PESAN_GAGAL: Record<number, string> = {
  1: "Izin lokasi ditolak. Ketuk peta untuk menaruh pin, atau izinkan lokasi di pengaturan browser.",
  2: "Lokasi belum ditemukan. Ketuk peta untuk menaruh pin, atau coba lagi di tempat terbuka.",
  3: "Pencarian lokasi terlalu lama. Ketuk peta untuk menaruh pin.",
};

const SURABAYA: Koordinat = { lat: -7.257472, lng: 112.752088 };

// Peta langsung tampil. GPS dicari otomatis saat halaman dibuka (kecuali lokasi sudah tersimpan),
// lalu pin bisa digeser atau dipindah dengan mengetuk peta. Lat/lng dikirim lewat input tersembunyi.
export function PilihLokasi({ judul, keterangan, wajib = false, sudahAda = false, awal = null, galat, onPilih, otomatis = true }: Props) {
  const [titik, setTitikMentah] = useState<Titik | null>(null);
  const [sedangCari, setSedangCari] = useState(false);
  const [gagal, setGagal] = useState<string | null>(null);
  const onPilihRef = useRef(onPilih);
  onPilihRef.current = onPilih;

  function setTitik(t: Titik) {
    setTitikMentah(t);
    onPilihRef.current?.({ lat: t.lat, lng: t.lng });
  }

  function pilihPin(posisi: Koordinat) {
    setGagal(null);
    setTitik({ lat: Number(posisi.lat.toFixed(6)), lng: Number(posisi.lng.toFixed(6)), akurasi: null });
  }

  function cariLokasi() {
    if (!("geolocation" in navigator)) {
      setGagal("Browser ini tidak mendukung lokasi. Ketuk peta untuk menaruh pin.");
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

  // Cari GPS sekali saat dibuka bila belum ada lokasi tersimpan.
  const sudahDicari = useRef(false);
  useEffect(() => {
    if (sudahDicari.current || sudahAda || !otomatis) return;
    sudahDicari.current = true;
    cariLokasi();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pesanGalat = gagal ?? (titik ? undefined : galat);
  const tampil = titik ?? awal;

  return (
    <div className="grid gap-2">
      <div className="flex items-end justify-between gap-3">
        <p className="text-sm font-semibold text-tinta">
          {judul}
          {wajib && <span className="text-bahaya" aria-hidden="true"> *</span>}
        </p>
        <p className="text-[13px] text-redup" aria-live="polite">
          {sedangCari
            ? "Mencari lokasimu…"
            : titik
              ? titik.akurasi === null ? "Pin dipindah manual" : `GPS · ketelitian ± ${titik.akurasi} m`
              : sudahAda ? "Lokasi tersimpan" : "Belum ada pin"}
        </p>
      </div>
      <div className={gabung("relative", pesanGalat && "rounded-xl ring-2 ring-bahaya")}>
        <Peta pusat={tampil ?? SURABAYA} pilihan={tampil} onPilih={sedangCari ? undefined : pilihPin} zoomMin={tampil ? 16 : undefined} />
        {sedangCari && (
          <div className="pointer-events-none absolute inset-x-0 top-3 z-[500] mx-auto flex w-fit items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm font-semibold shadow-halus">
            <Ikon nama="putar" ukuran={16} className="animate-spin" />Mencari lokasimu…
          </div>
        )}
      </div>
      {pesanGalat ? (
        <p role="alert" className="flex items-start gap-1.5 text-[13px] leading-[18px] font-medium text-bahaya">
          <Ikon nama="peringatan" ukuran={16} className="mt-px shrink-0" />
          <span>
            {pesanGalat}{" "}
            {gagal && <button type="button" onClick={cariLokasi} className="font-semibold underline">Coba GPS lagi</button>}
          </span>
        </p>
      ) : (
        <p className="flex items-start gap-1.5 text-[13px] leading-[18px] text-redup">
          <Ikon nama="pin" ukuran={16} className="mt-px shrink-0" />
          <span>
            {keterangan} Geser pin atau ketuk peta bila kurang tepat.{" "}
            {!sedangCari && (!otomatis || sudahAda) && (
              <button type="button" onClick={cariLokasi} className="font-semibold text-hijau-tua underline underline-offset-2">Pakai lokasiku sekarang</button>
            )}
          </span>
        </p>
      )}
      <input type="hidden" name="lat" value={titik?.lat ?? ""} />
      <input type="hidden" name="lng" value={titik?.lng ?? ""} />
    </div>
  );
}
