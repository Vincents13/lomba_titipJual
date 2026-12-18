"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode, Fragment } from "react";
import { Ikon } from "@/components/ui/ikon";
import { kelasTombol } from "@/components/ui/gaya";
import { SLIDER_KOMISI, SLIDER_RADIUS, SLIDER_RATING } from "@/lib/katalog/filter";
import { JENIS_TOKO, KATEGORI_PRODUK, LABEL_JENIS_TOKO, LABEL_KATEGORI_PRODUK } from "@/lib/profil/pilihan";

// Panel filter katalog. Di HP tampil sebagai lembar dari bawah lewat tombol Filter; di layar lebar
// menjadi kolom samping. Isian kosong dibuang dari URL supaya tautan tetap rapi.

export type BagianFilter = "kategori" | "harga" | "merintis" | "cocok" | "radius" | "jenis" | "komisi" | "menerima" | "kota" | "rating" | "verif";

export type NilaiPanel = {
  q: string;
  kategori?: string;
  kota?: string;
  rating?: number;
  verif: boolean;
  jenis?: string;
  komisiMaks?: number;
  radius?: number;
  menerima: boolean;
  hargaMin?: number;
  hargaMaks?: number;
  merintis: boolean;
  cocok: boolean;
  urut?: string;
};

type Props = {
  aksi: string;
  nilai: NilaiPanel;
  bagian: BagianFilter[];
  kota: string[];
  jumlahAktif: number;
  // Asal titik jarak: "profil" (pin akun), "gps" (dari URL), atau null.
  sumberLokasi: "profil" | "gps" | null;
  tersembunyi?: Record<string, string>;
  placeholder: string;
  judulToko?: string;
};

function Chip({ nama, nilai, label, terpilih }: { nama: string; nilai: string; label: string; terpilih: boolean }) {
  return (
    <label className="cursor-pointer">
      <input type="radio" name={nama} value={nilai} defaultChecked={terpilih} className="peer sr-only" />
      <span className="inline-flex min-h-10 items-center rounded-full border border-garis-isian/60 bg-white px-3.5 text-sm peer-checked:border-hijau peer-checked:bg-hijau-lembut peer-checked:font-semibold peer-checked:text-hijau-tua peer-focus-visible:ring-2 peer-focus-visible:ring-hijau peer-focus-visible:ring-offset-2">
        {label}
      </span>
    </label>
  );
}

function Saklar({ nama, label, terpilih }: { nama: string; label: string; terpilih: boolean }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm">
      {label}
      <input type="checkbox" name={nama} value="1" defaultChecked={terpilih} className="size-5 shrink-0 accent-hijau" />
    </label>
  );
}

// Slider satu nilai. Posisi `semua` berarti tanpa batas: nilainya tidak dikirim ke URL.
function Penggeser({ nama, label, rentang, awal, teks, ujung }: {
  nama: string;
  label: string;
  rentang: { min: number; maks: number; langkah: number; semua: number };
  awal?: number;
  teks: (n: number) => string;
  ujung: [string, string];
}) {
  const [n, setN] = useState(awal ?? rentang.semua);
  const semua = n === rentang.semua;
  const persen = ((n - rentang.min) / (rentang.maks - rentang.min)) * 100;
  return (
    <div className="grid gap-1">
      <p className="flex items-baseline justify-between gap-2 text-sm">
        <span className="text-redup">{label}</span>
        <output htmlFor={`geser-${nama}`} className={`font-bold tabular-nums ${semua ? "text-redup" : "text-hijau-tua"}`}>{teks(n)}</output>
      </p>
      <input id={`geser-${nama}`} type="range" min={rentang.min} max={rentang.maks} step={rentang.langkah} value={n}
        onChange={(e) => setN(Number(e.currentTarget.value))} aria-label={label} aria-valuetext={teks(n)}
        style={{ background: `linear-gradient(to right, ${semua ? "var(--color-garis-isian)" : "var(--color-hijau)"} ${persen}%, var(--color-garis) ${persen}%)` }}
        className={`h-2 w-full cursor-pointer appearance-none rounded-full accent-hijau ${semua ? "[&::-moz-range-thumb]:bg-samar [&::-webkit-slider-thumb]:bg-samar" : "[&::-moz-range-thumb]:bg-hijau [&::-webkit-slider-thumb]:bg-hijau"} focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-hijau [&::-moz-range-thumb]:size-6 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-webkit-slider-thumb]:size-6 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:shadow`} />
      <p className="flex justify-between text-[12px] text-samar"><span>{ujung[0]}</span><span>{ujung[1]}</span></p>
      {!semua && <input type="hidden" name={nama} value={n} />}
    </div>
  );
}

function Kelompok({ judul, children }: { judul: string; children: ReactNode }) {
  return (
    <fieldset className="grid gap-2 border-t border-garis pt-4 first:border-0 first:pt-0">
      <legend className="mb-2 text-sm font-bold">{judul}</legend>
      {children}
    </fieldset>
  );
}

export function PanelFilter({ aksi, nilai, bagian, kota, jumlahAktif, sumberLokasi, tersembunyi = {}, placeholder, judulToko }: Props) {
  const router = useRouter();
  const [buka, setBuka] = useState(false);
  const [gps, setGps] = useState<{ lat: string; lng: string } | null>(null);
  const [statusGps, setStatusGps] = useState<"diam" | "cari" | "gagal">("diam");
  // Isian form mengikuti filter di alamat. Kunci berubah saat filter diterapkan atau diatur ulang,
  // jadi form dibuat ulang dan pilihan yang belum diterapkan tidak tertinggal.
  const kunci = JSON.stringify(nilai);
  const [diubahUntuk, setDiubahUntuk] = useState<string | null>(null);
  const belumDiterapkan = diubahUntuk === kunci;
  const ada = (b: BagianFilter) => bagian.includes(b);
  const adaLokasi = sumberLokasi !== null || gps !== null;
  const bagianToko = (["radius", "jenis", "komisi", "menerima"] as const).filter(ada);

  function pakaiGps() {
    if (!("geolocation" in navigator)) return setStatusGps("gagal");
    setStatusGps("cari");
    navigator.geolocation.getCurrentPosition(
      // Dibulatkan 2 desimal (sekitar 1 km) karena titik ini ikut tampil di alamat halaman.
      (pos) => { setGps({ lat: pos.coords.latitude.toFixed(2), lng: pos.coords.longitude.toFixed(2) }); setStatusGps("diam"); },
      () => setStatusGps("gagal"),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }

  function kirim(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // Tombol urutan ikut mengirim form ini, jadi pilihan filter yang belum diterapkan tidak hilang.
    const pengirim = (e.nativeEvent as SubmitEvent).submitter;
    const data = new FormData(e.currentTarget);
    const p = new URLSearchParams();
    for (const [k, v] of data.entries()) if (typeof v === "string" && v.trim() !== "") p.set(k, v.trim());
    // Diatur terakhir supaya menimpa isian urut tersembunyi, apa pun urutan elemennya di halaman.
    if (pengirim instanceof HTMLButtonElement && pengirim.name) p.set(pengirim.name, pengirim.value);
    setBuka(false);
    setDiubahUntuk(null);
    router.push(`${aksi}${p.size ? `?${p.toString()}` : ""}`);
  }

  const atur = new URLSearchParams(tersembunyi);
  const tautanReset = `${aksi}${atur.size ? `?${atur.toString()}` : ""}`;

  return (
    // Panel ikut tergulir bersama halaman (tidak menempel), sama seperti di Cari toko: tombol Terapkan
    // langsung terlihat begitu panel digulir ke bawah, tanpa menunggu daftar hasil habis.
    <form key={kunci} id="form-filter" onSubmit={kirim} onChange={() => setDiubahUntuk(kunci)} role="search" className="grid content-start gap-3">
      {Object.entries(tersembunyi).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {nilai.urut && <input type="hidden" name="urut" value={nilai.urut} />}
      {gps && <><input type="hidden" name="lat" value={gps.lat} /><input type="hidden" name="lng" value={gps.lng} /></>}

      <div className="flex gap-2">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Cari</span>
          <Ikon nama="cari" ukuran={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-samar" />
          <input name="q" type="search" defaultValue={nilai.q} maxLength={80} placeholder={placeholder}
            className="h-12 w-full rounded-full border border-garis-isian bg-white pr-4 pl-10 text-base outline-none focus:ring-2 focus:ring-hijau" />
        </label>
        <button type="button" onClick={() => setBuka(true)} aria-expanded={buka} aria-controls="lembar-filter"
          className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full border border-garis-isian bg-white px-4 text-sm font-semibold lg:hidden">
          Filter{jumlahAktif > 0 && <span className="grid size-5 place-items-center rounded-full bg-hijau text-[11px] text-white">{jumlahAktif}</span>}
        </button>
      </div>

      <div className={buka ? "fixed inset-0 z-40 bg-tinta/40 lg:static lg:z-auto lg:bg-transparent" : "hidden lg:block"}
        onClick={(e) => { if (e.target === e.currentTarget) setBuka(false); }}>
        <div id="lembar-filter" role={buka ? "dialog" : undefined} aria-modal={buka || undefined} aria-label="Filter"
          className="absolute inset-x-0 bottom-0 grid max-h-[88dvh] grid-rows-[auto_minmax(0,1fr)_auto] rounded-t-3xl bg-white lg:static lg:max-h-none lg:rounded-2xl">
          <div className="flex items-center justify-between px-4 pt-4 lg:pt-4">
            <h2 className="text-lg font-bold">Filter</h2>
            <button type="button" onClick={() => setBuka(false)} className="grid size-11 place-items-center rounded-full lg:hidden" aria-label="Tutup filter">
              <Ikon nama="silang" />
            </button>
          </div>

          <div className="grid min-h-0 content-start gap-4 overflow-y-auto overscroll-contain px-4 py-3 lg:overflow-visible">
            {ada("kategori") && (
              <Kelompok judul="Kategori">
                <div className="flex flex-wrap gap-2">
                  <Chip nama="kategori" nilai="" label="Semua" terpilih={!nilai.kategori} />
                  {KATEGORI_PRODUK.map((k) => <Chip key={k} nama="kategori" nilai={k} label={LABEL_KATEGORI_PRODUK[k]} terpilih={nilai.kategori === k} />)}
                </div>
                {ada("cocok") && <Saklar nama="cocok" label="Hanya kategori yang diterima tokoku" terpilih={nilai.cocok} />}
              </Kelompok>
            )}

            {ada("harga") && (
              <Kelompok judul="Harga jual">
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5">
                  {([["hmin", "Min", "Harga minimal", nilai.hargaMin], ["hmaks", "Maks", "Harga maksimal", nilai.hargaMaks]] as const).map(([nama, ph, label, v], i) => (
                    <Fragment key={nama}>
                      {i === 1 && <span aria-hidden className="text-samar">–</span>}
                      {/* "Rp" menempel di dalam kotak, satu baris, supaya teks tidak terpotong atau turun baris. */}
                      <label className="flex h-11 min-w-0 items-center gap-1 rounded-xl border border-garis-isian bg-white px-2.5 focus-within:ring-2 focus-within:ring-aksen-tua">
                        <span aria-hidden className="shrink-0 text-sm text-redup">Rp</span>
                        <input name={nama} type="number" inputMode="numeric" min={0} step={500} defaultValue={v ?? ""} placeholder={ph} aria-label={label}
                          className="h-full w-full min-w-0 bg-transparent text-sm tabular-nums outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" />
                      </label>
                    </Fragment>
                  ))}
                </div>
              </Kelompok>
            )}

            {ada("rating") && (
              <Kelompok judul="Tingkat laku">
                <Penggeser key={`rating-${nilai.rating ?? ""}`} nama="rating" label="Laku minimal" rentang={SLIDER_RATING} awal={nilai.rating}
                  teks={(n) => (n === SLIDER_RATING.semua ? "Semua" : `${n}% ke atas`)} ujung={["Semua", "95%"]} />
                <p className="text-[12px] text-samar">Persen barang titipan yang terjual, dari kunjungan 90 hari terakhir.</p>
              </Kelompok>
            )}

            {(ada("verif") || ada("merintis")) && (
              <Kelompok judul="Akun">
                {ada("verif") && <Saklar nama="verif" label="Hanya yang terverifikasi" terpilih={nilai.verif} />}
                {ada("merintis") && <Saklar nama="merintis" label="UMKM Sedang Merintis" terpilih={nilai.merintis} />}
              </Kelompok>
            )}

            {ada("kota") && kota.length > 0 && (
              <Kelompok judul="Kota">
                <select name="kota" defaultValue={nilai.kota ?? ""} aria-label="Kota" className="h-11 rounded-xl border border-garis-isian bg-white px-3 text-sm">
                  <option value="">Semua kota</option>
                  {kota.map((k) => <option key={k} value={k}>{k}</option>)}
                </select>
              </Kelompok>
            )}

            {bagianToko.length > 0 && judulToko && <p className="border-t border-garis pt-4 text-[13px] font-semibold text-redup">{judulToko}</p>}

            {ada("radius") && (
              <Kelompok judul="Jarak dari lokasimu">
                {adaLokasi ? (
                  <Penggeser key={`radius-${nilai.radius ?? ""}`} nama="radius" label="Paling jauh" rentang={SLIDER_RADIUS} awal={nilai.radius}
                    teks={(n) => (n === SLIDER_RADIUS.semua ? "Semua jarak" : `${n} km`)} ujung={["1 km", "Semua"]} />
                ) : null}
                <p className="text-[12px] text-samar">
                  {gps ? "Memakai lokasi GPS saat ini." : sumberLokasi === "gps" ? "Memakai lokasi GPS." : sumberLokasi === "profil" ? "Diukur dari pin lokasi di profilmu." : "Izinkan lokasi untuk memfilter jarak."}
                </p>
                {sumberLokasi !== "profil" && (
                  <button type="button" onClick={pakaiGps} disabled={statusGps === "cari"} className="inline-flex min-h-11 w-fit items-center gap-2 text-sm font-semibold text-hijau-tua">
                    <Ikon nama="target" ukuran={18} />{statusGps === "cari" ? "Mencari lokasi…" : gps || sumberLokasi === "gps" ? "Perbarui lokasiku" : "Pakai lokasiku sekarang"}
                  </button>
                )}
                {statusGps === "gagal" && <p role="alert" className="text-[12px] text-bahaya-teks">Lokasi tidak bisa dibaca. Izinkan akses lokasi di browser.</p>}
              </Kelompok>
            )}

            {ada("jenis") && (
              <Kelompok judul="Jenis toko">
                <div className="flex flex-wrap gap-2">
                  <Chip nama="jenis" nilai="" label="Semua" terpilih={!nilai.jenis} />
                  {JENIS_TOKO.map((j) => <Chip key={j} nama="jenis" nilai={j} label={LABEL_JENIS_TOKO[j]} terpilih={nilai.jenis === j} />)}
                </div>
              </Kelompok>
            )}

            {ada("komisi") && (
              <Kelompok judul="Komisi toko paling tinggi">
                <Penggeser key={`komisi-${nilai.komisiMaks ?? ""}`} nama="komisi" label="Maksimal" rentang={SLIDER_KOMISI} awal={nilai.komisiMaks}
                  teks={(n) => (n === SLIDER_KOMISI.semua ? "Semua" : `${n}% atau kurang`)} ujung={["5%", "Semua"]} />
              </Kelompok>
            )}

            {ada("menerima") && (
              <Kelompok judul="Status toko">
                <Saklar nama="menerima" label="Hanya yang sedang menerima titipan" terpilih={nilai.menerima} />
              </Kelompok>
            )}
          </div>

          <div className="grid gap-2 border-t border-garis p-4">
            {belumDiterapkan && (
              <p role="status" className="flex items-center gap-1.5 text-[13px] font-semibold text-tunggu">
                <Ikon nama="peringatan" ukuran={16} className="shrink-0" />Pilihan belum diterapkan ke hasil.
              </p>
            )}
            <div className="grid grid-cols-2 gap-2">
              <Link href={tautanReset} onClick={() => { setBuka(false); setDiubahUntuk(null); }} className={kelasTombol("garis", true)}>Atur ulang</Link>
              <button type="submit" className={kelasTombol("utama", true)}>Terapkan</button>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

// Baris urutan di atas hasil. Setiap pilihan adalah tombol yang mengirim form filter (atribut
// form), jadi pilihan filter yang sudah diubah tetapi belum diterapkan ikut terbawa.
export function BarisUrutan({ pilihan, aktif }: { dasar?: string; params?: Record<string, string | string[] | undefined>; pilihan: { nilai: string; label: string }[]; aktif: string }) {
  return (
    <nav aria-label="Urutkan" className="-mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:px-0">
      {pilihan.map((u) => (
        <button key={u.nilai} type="submit" form="form-filter" name="urut" value={u.nilai} aria-current={aktif === u.nilai ? "true" : undefined}
          className={`inline-flex min-h-10 shrink-0 items-center border-b-2 px-3 text-sm ${aktif === u.nilai ? "border-hijau font-bold text-tinta" : "border-transparent text-redup hover:text-tinta"}`}>
          {u.label}
        </button>
      ))}
    </nav>
  );
}
