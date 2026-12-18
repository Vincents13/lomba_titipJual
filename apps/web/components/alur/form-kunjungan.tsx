"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import { BatangPersen, JumlahBarang } from "@/components/alur/angka";
import { BarisTitip, useIsianTitip } from "@/components/alur/form-titip";
import { lengkapiLokasi, useIdPermintaan } from "@/components/alur/kirim";
import { Ikon } from "@/components/ui/ikon";
import { Pesan } from "@/components/ui/pesan";
import { gabung, kelasTombol } from "@/components/ui/gaya";
import { rupiah } from "@/lib/format/angka";
import { selesaiDihitung } from "@/lib/laporan/akuntansi";
import { galatKunjungan, pratinjauKunjungan } from "@/lib/titip/aturan";
import { tanggalPendek } from "@/lib/format/tanggal";
import { catatKunjungan, revisiKunjungan, type HasilAksi } from "@/server/alur/actions";
import type { ProdukRak, ProdukTitip, SyaratToko } from "@/server/alur/titip";

// Isian per produk: hitung = ikut dihitung di kunjungan ini, tetap = sisa ditinggal di rak,
// kembali = dibawa pulang. Laku = di rak − tetap − kembali (keputusan pemilik 16 Des).
export type IsianProduk = { hitung: boolean; tetap: number; kembali: number };
export type IsianAwal = Record<string, IsianProduk>;

// Produk wajib dihitung bila ada barang yang masa titipnya habis (kecuali masih di nota lain).
function wajib(p: ProdukRak) {
  return p.habis > 0 && !p.tertunda;
}

// Harga setor barang yang ada di rak. Bila pengantaran memakai harga berbeda, tampil sebagai rentang.
function teksHargaSetor(item: { hargaSetor: number; sisa: number }[]): string {
  const harga = [...new Set(item.filter((i) => i.sisa > 0).map((i) => i.hargaSetor))].sort((a, b) => a - b);
  if (harga.length === 0) return "-";
  return harga.length === 1 ? rupiah(harga[0]!) : `${rupiah(harga[0]!)}–${rupiah(harga[harga.length - 1]!)}`;
}

export function FormKunjungan({
  kemitraanId, namaToko, mandiri, rak, isiUlang, syarat, hariIni, awal, revisi, dari,
}: {
  kemitraanId: string;
  // Halaman asal form (?dari=…), dibawa ke nota setelah tersimpan agar tautan kembali tetap benar.
  dari?: string;
  namaToko: string;
  mandiri: boolean;
  rak: ProdukRak[];
  isiUlang: ProdukTitip[];
  syarat: SyaratToko;
  hariIni: string;
  awal?: IsianAwal;
  revisi?: { notaId: string; versi: number; totalLama: number };
}) {
  const [status, kirim, sedang] = useActionState<HasilAksi, FormData>(revisi ? revisiKunjungan : catatKunjungan, {});
  const [isi, setIsi] = useState<IsianAwal>(() =>
    Object.fromEntries(rak.map((p) => [p.produkId, awal?.[p.produkId] ?? {
      // Bawaan: produk yang masa titipnya habis, atau satu-satunya produk di rak, ikut dihitung.
      hitung: !p.tertunda && (wajib(p) || rak.length === 1 || !!revisi),
      tetap: 0,
      kembali: 0,
    }])),
  );
  const ubahIsi = (id: string, ubah: Partial<IsianProduk>) => setIsi((s) => ({ ...s, [id]: { ...s[id], ...ubah } }));
  const [isiUlangAktif, setIsiUlangAktif] = useState(!revisi);
  const ulang = useIsianTitip(isiUlang, syarat.komisi);
  const [catatan, setCatatan] = useState("");
  const [alasanRevisi, setAlasanRevisi] = useState("");
  const [lokasiSibuk, setLokasiSibuk] = useState(false);
  const permintaan = useIdPermintaan([JSON.stringify(isi), JSON.stringify(ulang.baris.map((b) => [b.jumlah, b.harga])), isiUlangAktif, catatan]);

  const hasil = rak.map((p) => {
    const v = isi[p.produkId];
    const dihitung = !p.tertunda && (v.hitung || wajib(p) || !!revisi);
    const galat = dihitung ? galatKunjungan(p.diantar, v.tetap, v.kembali, revisi ? 0 : p.habis) : null;
    const { laku, tagihan } = dihitung && !galat ? pratinjauKunjungan(p.item, v.tetap, v.kembali) : { laku: 0, tagihan: 0 };
    // Persen laku memakai rumus yang sama dengan laporan dan penilaian: laku ÷ barang yang selesai
    // dihitung (laku + dibawa pulang). Barang yang masih di rak dihitung di kunjungan berikutnya.
    const selesai = selesaiDihitung({ laku, retur: 0, ditarik: v.kembali });
    return {
      p, ...v, dihitung, galat, laku, tagihan, selesai,
      persen: selesai > 0 ? Math.round((laku / selesai) * 100) : 0,
    };
  });
  const dihitung = hasil.filter((h) => h.dihitung);
  const total = dihitung.reduce((s, h) => s + h.tagihan, 0);
  const totalLaku = dihitung.reduce((s, h) => s + h.laku, 0);
  const totalSelesai = dihitung.reduce((s, h) => s + h.selesai, 0);
  const ulangDipilih = isiUlangAktif ? ulang.baris.filter((b) => b.jumlah > 0) : [];
  const galatUlang = ulangDipilih.some((b) => b.galat);
  const samaDenganLama = revisi && total === revisi.totalLama && hasil.every((h) => (awal?.[h.p.produkId]?.kembali ?? 0) === h.kembali && (awal?.[h.p.produkId]?.tetap ?? 0) === h.tetap);

  const alasan = dihitung.length === 0
    ? "Pilih minimal satu produk yang dihitung."
    : hasil.some((h) => h.galat)
    ? "Perbaiki jumlah yang merah dulu."
    : galatUlang ? "Ada produk isi ulang yang belum cocok dengan komisi toko. Ubah harganya di Produk saya atau kosongkan jumlahnya."
    : revisi && alasanRevisi.trim() === "" ? "Tulis alasan revisi dulu."
    : samaDenganLama ? "Angkanya masih sama dengan hitungan sebelumnya."
    : null;
  const sibuk = sedang || lokasiSibuk;

  async function kirimForm(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (alasan || sibuk) return;
    const data = new FormData(e.currentTarget);
    if (!revisi) {
      data.set("idPermintaan", permintaan.ambil());
      setLokasiSibuk(true);
      await lengkapiLokasi(data);
      setLokasiSibuk(false);
    }
    startTransition(() => kirim(data));
  }

  return (
    <form onSubmit={kirimForm} className="grid gap-4 pb-36 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:pb-0">
      <div className="grid gap-4">
        <input type="hidden" name="kemitraanId" value={kemitraanId} />
        {dari && !revisi && <input type="hidden" name="dari" value={dari} />}
        {revisi && <input type="hidden" name="notaId" value={revisi.notaId} />}
        {revisi && <input type="hidden" name="versi" value={revisi.versi} />}

        <section aria-labelledby="judul-hitung" className="grid gap-3">
          <h2 id="judul-hitung" className="text-lg font-bold">1. Hitung produk</h2>
          <p className="-mt-2 text-sm text-redup">
            Pilih produk yang kamu hitung hari ini. Sisa yang masih bagus boleh tetap di rak; yang masa titipnya habis wajib dibawa pulang.
            Laku = di rak − masih di rak − dibawa pulang.
          </p>
          <ul className="grid gap-3">
            {hasil.map((h) => {
              const bolehTetap = revisi ? h.p.diantar : h.p.diantar - h.p.habis;
              const terkunci = !!revisi || wajib(h.p);
              return (
                <li key={h.p.produkId} className={gabung("grid gap-3 rounded-2xl p-4", "bg-white", h.galat && "ring-2 ring-bahaya/40", !h.dihitung && "bg-white/60")}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="grid gap-0.5">
                      <p className="font-semibold">{h.p.nama}</p>
                      {!revisi && (
                        <p className={gabung("text-[13px]", h.p.habis > 0 ? "font-semibold text-bahaya" : "text-redup")}>
                          {h.p.tertunda
                            ? `Menunggu konfirmasi toko di ${h.p.tertunda.nomor}`
                            : h.p.habis > 0
                              ? h.p.habis === h.p.diantar ? "Masa titip habis. Wajib dihitung dan dibawa pulang." : `${h.p.habis} ${h.p.satuan} masa titipnya habis. Wajib dibawa pulang.`
                              : h.p.ambil ? `Ambil sisa paling lambat ${tanggalPendek(h.p.ambil)}` : null}
                        </p>
                      )}
                    </div>
                    <div className="shrink-0 text-right text-sm text-redup">
                      <p>di rak <strong className="text-tinta tabular-nums">{h.p.diantar}</strong></p>
                      {/* Harga setor terkunci saat barang diantar, jadi bisa beda dengan harga di Produk saya. */}
                      <p className="text-[13px] tabular-nums" title="Harga setor saat barang diantar">setor {teksHargaSetor(h.p.item)}/{h.p.satuan}</p>
                    </div>
                  </div>
                  {!h.p.tertunda && !revisi && (
                    <label className={gabung("flex min-h-11 w-fit items-center gap-2 text-sm font-semibold", terkunci && "text-redup")}>
                      <input type="checkbox" checked={h.dihitung} disabled={terkunci}
                        onChange={(e) => ubahIsi(h.p.produkId, { hitung: e.currentTarget.checked })}
                        className="size-5 accent-[#1e6b45]" />
                      Hitung hari ini
                    </label>
                  )}
                  {h.dihitung && (
                    <>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {bolehTetap > 0 ? (
                          <JumlahBarang label="Masih di rak" nilai={h.tetap} max={bolehTetap}
                            onChange={(n) => ubahIsi(h.p.produkId, { tetap: n })} />
                        ) : (
                          <p className="self-center text-[13px] text-redup">Semua sisa wajib dibawa pulang.</p>
                        )}
                        <JumlahBarang label="Dibawa pulang" nilai={h.kembali} max={h.p.diantar}
                          onChange={(n) => ubahIsi(h.p.produkId, { kembali: n })} />
                      </div>
                      {h.galat ? (
                        <p className="flex items-center gap-1.5 text-[13px] font-semibold text-bahaya"><Ikon nama="peringatan" ukuran={16} />{h.galat}</p>
                      ) : (
                        <div className="grid gap-1.5">
                          <div className="flex items-baseline justify-between text-sm">
                            <span>Laku <strong className="tabular-nums">{h.laku}</strong> dari {h.selesai} selesai dihitung{h.selesai > 0 ? ` · ${h.persen}%` : ""}{h.tetap > 0 ? ` · ${h.tetap} masih di rak` : ""}</span>
                            <strong className="tabular-nums">{rupiah(h.tagihan)}</strong>
                          </div>
                          <BatangPersen persen={h.persen} />
                        </div>
                      )}
                      <input type="hidden" name="hitung_produk" value={h.p.produkId} />
                      <input type="hidden" name="tetap" value={h.tetap} />
                      <input type="hidden" name="kembali" value={h.kembali} />
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        {!revisi && (
          <section aria-labelledby="judul-ulang" className="grid gap-3">
            <div className="flex items-center justify-between gap-3">
              <h2 id="judul-ulang" className="text-lg font-bold">2. Isi ulang rak</h2>
              <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
                <input type="checkbox" checked={isiUlangAktif} onChange={(e) => setIsiUlangAktif(e.currentTarget.checked)} className="size-5 accent-[#1e6b45]" />
                Isi ulang
              </label>
            </div>
            {isiUlangAktif ? (
              <ul className="grid gap-3">
                {ulang.baris.map((b) => (
                  <BarisTitip key={b.p.id} b={b} syarat={syarat} hariIni={hariIni} ubah={ulang.ubah} awalan="isi_" />
                ))}
              </ul>
            ) : (
              <p className="rounded-2xl bg-white p-4 text-sm text-redup">Tidak mengisi ulang hari ini.</p>
            )}
          </section>
        )}

        {revisi ? (
          <div className="grid gap-1.5">
            <label htmlFor="alasan" className="text-sm font-semibold">Alasan revisi</label>
            <textarea id="alasan" name="alasan" required maxLength={500} rows={3} value={alasanRevisi}
              onChange={(e) => setAlasanRevisi(e.currentTarget.value)}
              className="rounded-xl border border-garis-isian bg-white p-3 outline-none focus:ring-2 focus:ring-aksen-tua" />
          </div>
        ) : (
          <div className="grid gap-1.5">
            <label htmlFor="catatan" className="text-sm font-semibold">Catatan (opsional)</label>
            <input id="catatan" name="catatan" maxLength={500} value={catatan} onChange={(e) => setCatatan(e.currentTarget.value)}
              className="h-12 rounded-xl border border-garis-isian bg-white px-3.5 outline-none focus:ring-2 focus:ring-aksen-tua" />
          </div>
        )}
      </div>

      <aside className="fixed inset-x-0 di-atas-nav z-20 border-t border-garis bg-white p-3 lg:sticky lg:top-20 lg:rounded-2xl lg:border-0 lg:p-4">
        <div className="mx-auto grid max-w-xl gap-2">
          <div className="hidden gap-1 text-sm lg:grid">
            <p className="font-bold">Ringkasan · {namaToko}</p>
            <p className="text-redup">{dihitung.length} produk dihitung · laku {totalLaku} dari {totalSelesai} yang selesai dihitung ({totalSelesai ? Math.round((totalLaku / totalSelesai) * 100) : 0}%)</p>
            {!revisi && isiUlangAktif && <p className="text-redup">Isi ulang {ulangDipilih.reduce((s, b) => s + b.jumlah, 0)} barang</p>}
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-sm text-redup">Tagihan kunjungan</span>
            <strong className="text-xl tabular-nums">{rupiah(total)}</strong>
          </div>
          {revisi && <p className="text-[13px] text-redup">Sebelumnya {rupiah(revisi.totalLama)}</p>}
          {status.pesan && <Pesan jenis="galat">{status.pesan}</Pesan>}
          <button type="submit" disabled={!!alasan || sibuk} aria-busy={sibuk} className={kelasTombol("utama", true)}>
            {sibuk ? <><Ikon nama="putar" className="animate-spin" />Menyimpan…</>
              : revisi ? "Kirim revisi" : mandiri ? "Simpan kunjungan" : "Simpan & minta konfirmasi"}
          </button>
          {alasan && <p className="text-center text-[13px] text-redup">{alasan}</p>}
        </div>
      </aside>
    </form>
  );
}
