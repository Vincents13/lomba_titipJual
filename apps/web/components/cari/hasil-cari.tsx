"use client";

import { useState } from "react";
import { BandingkanToko } from "./bandingkan-toko";
import { BarisToko, DaftarToko } from "@/components/katalog/kartu";
import { Peta, type Koordinat } from "@/components/peta/peta";
import { kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { cocokKomisi } from "@/lib/titip/aturan";
import type { TokoKatalog } from "@/server/alur/jelajah";

type Produk = { id: string; nama: string; kategori: string; satuan: string; harga_jual: number; harga_setor_standar: number; modal: number | null };
// kueri: filter Cari toko saat ini, dibawa ke detail toko supaya tombol kembali tidak menghapus filter.
type Props = { toko: TokoKatalog[]; pusat: Koordinat | null; radius?: number; produk: Produk | null; kueri: string };

export function tautanDetailToko(id: string, kueri: string) {
  return `/umkm/cari/${id}${kueri ? `?dari=${encodeURIComponent(kueri)}` : ""}`;
}

// Hasil Cari toko untuk UMKM: daftar atau peta, cocok tidaknya harga produk dengan komisi toko, dan bandingkan
// 2–3 toko. Jarak adalah garis lurus dari pin lokasi usaha.
export function HasilCari({ toko, pusat, radius, produk, kueri }: Props) {
  const [mode, setMode] = useState<"daftar" | "peta">("daftar");
  const [dipilih, setDipilih] = useState<string[]>([]);
  const [bandingkan, setBandingkan] = useState(false);
  const pilihan = dipilih.flatMap((id) => toko.filter((t) => t.id === id));

  function pilih(id: string) {
    setDipilih((lama) => (lama.includes(id) ? lama.filter((i) => i !== id) : lama.length < 3 ? [...lama, id] : lama));
  }

  return (
    <div className="grid gap-3">
      {pusat && (
        <div className="grid w-full grid-cols-2 gap-1 rounded-full bg-white p-1 sm:w-64">
          {(["daftar", "peta"] as const).map((v) => (
            <button key={v} type="button" aria-pressed={mode === v} onClick={() => setMode(v)}
              className={`min-h-10 rounded-full text-sm font-semibold ${mode === v ? "bg-hijau text-white" : "text-redup"}`}>
              {v === "daftar" ? "Daftar" : "Peta"}
            </button>
          ))}
        </div>
      )}

      {pilihan.length > 0 && (
        // Lengket di bawah kepala aplikasi supaya tetap terlihat saat menggulir daftar toko.
        <section aria-label="Pilihan perbandingan" className="sticky top-20 z-10 flex flex-wrap items-center gap-2 rounded-2xl bg-hijau-lembut p-3 shadow-angkat">
          <p className="text-sm font-semibold text-hijau-tua">{pilihan.length}/3 dipilih</p>
          <button type="button" className={kelasTombol("utama", false, "min-h-10 px-4 text-sm")} disabled={pilihan.length < 2} onClick={() => {
            const buka = !bandingkan;
            setBandingkan(buka);
            // Tabel perbandingan muncul di atas daftar; gulir ke sana bila tombol ditekan dari bawah.
            if (buka) requestAnimationFrame(() => document.getElementById("tabel-bandingkan")?.scrollIntoView({ behavior: "smooth", block: "start" }));
          }}>
            {bandingkan && pilihan.length >= 2 ? "Tutup perbandingan" : "Bandingkan"}
          </button>
          <button type="button" className={kelasTombol("teks", false, "min-h-10 text-sm")} onClick={() => { setDipilih([]); setBandingkan(false); }}>Hapus pilihan</button>
        </section>
      )}
      {bandingkan && pilihan.length >= 2 && <div id="tabel-bandingkan" className="scroll-mt-40"><BandingkanToko toko={pilihan} produk={produk} kueri={kueri} /></div>}

      <div className="grid items-start gap-4">
        <div className={mode === "daftar" ? "" : "hidden"}>
          {toko.length === 0 ? (
            <div className="rounded-2xl bg-white p-8 text-center">
              <Ikon nama="cari" className="mx-auto text-hijau" ukuran={32} />
              <h2 className="mt-3 font-bold">Belum ada toko yang cocok</h2>
              <p className="mt-2 text-sm text-redup">Perbesar jarak atau kurangi filter.</p>
            </div>
          ) : (
            <DaftarToko label="Hasil pencarian toko">
              {toko.map((t) => {
                const k = produk ? cocokKomisi(produk.harga_jual, produk.harga_setor_standar, t.komisi_persen) : null;
                const cocok = produk ? t.kategori_diterima.length === 0 || t.kategori_diterima.some((k) => k === produk.kategori) : null;
                const aktif = dipilih.includes(t.id);
                return (
                  <BarisToko key={t.id} t={t} href={tautanDetailToko(t.id, kueri)}
                    tambahan={k && (
                      <div className="mt-1 grid gap-1">
                        {k.cocok ? (
                          <p className="w-fit rounded-lg bg-hijau-lembut px-2.5 py-1 text-[13px] font-semibold text-hijau-tua">Harga {produk!.nama} cocok</p>
                        ) : (
                          <p className="w-fit rounded-lg bg-tunggu-latar px-2.5 py-1 text-[13px] text-tunggu">
                            Toko minta komisi <strong>{t.komisi_persen}%</strong>, harga {produk!.nama} memberi {k.beri}%
                          </p>
                        )}
                        {cocok === false && <p className="text-[13px] text-tunggu">Kategori {produk!.nama} belum dicari toko ini</p>}
                      </div>
                    )}
                    aksi={
                      <label className="-mt-1 flex min-h-11 items-center gap-2 pb-2 pl-[92px] text-[13px] text-redup">
                        <input type="checkbox" className="size-4 accent-hijau" checked={aktif} disabled={!aktif && dipilih.length >= 3} onChange={() => pilih(t.id)} />
                        Bandingkan
                      </label>
                    } />
                );
              })}
            </DaftarToko>
          )}
        </div>
        {pusat && (
          <div className={mode === "peta" ? "" : "hidden"}>
            <Peta key={`${mode}-${radius ?? 0}`} pusat={pusat} radiusKm={radius} pilihan={pusat}
              pin={toko.flatMap((t) => (t.titik ? [{ id: t.id, nama: t.nama, ...t.titik, href: tautanDetailToko(t.id, kueri) }] : []))} />
            <p className="mt-2 text-xs text-redup">Titik tengah adalah lokasi usahamu. Jarak garis lurus, bukan jarak perjalanan.</p>
          </div>
        )}
      </div>
    </div>
  );
}
