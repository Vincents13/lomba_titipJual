"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import { BatangPersen, JumlahBarang } from "@/components/alur/angka";
import { BarisTitip, useIsianTitip } from "@/components/alur/form-titip";
import { lengkapiLokasi, useIdPermintaan } from "@/components/alur/kirim";
import { Ikon } from "@/components/ui/ikon";
import { Pesan } from "@/components/ui/pesan";
import { gabung, kelasTombol } from "@/components/ui/gaya";
import { rupiah } from "@/lib/format/angka";
import { galatKunjungan } from "@/lib/titip/aturan";
import { catatKunjungan, revisiKunjungan, type HasilAksi } from "@/server/alur/actions";
import type { ProdukRak, ProdukTitip, SyaratToko } from "@/server/alur/titip";

// Tagihan satu produk: barang kembali diambil dari pengantaran tertua, sisanya laku
// (sama dengan privat.bagi_hitungan: retur, ditarik, lalu laku dari item tertua).
export function tagihanProduk(p: ProdukRak, kembali: number) {
  let sisaKembali = Math.min(kembali, p.diantar);
  let tagihan = 0;
  for (const i of p.item) {
    const keluar = Math.min(sisaKembali, i.sisa);
    sisaKembali -= keluar;
    tagihan += (i.sisa - keluar) * i.hargaSetor;
  }
  return tagihan;
}

export type IsianAwal = Record<string, { kembali: number; dibuang: number }>;

export function FormKunjungan({
  kemitraanId, namaToko, mandiri, rak, isiUlang, syarat, hariIni, awal, revisi, fotoNota, tokoMandiriId, pola, ragu,
}: {
  kemitraanId: string;
  namaToko: string;
  mandiri: boolean;
  rak: ProdukRak[];
  isiUlang: ProdukTitip[];
  syarat: SyaratToko;
  hariIni: string;
  awal?: IsianAwal;
  revisi?: { notaId: string; versi: number; totalLama: number };
  fotoNota?: string;
  tokoMandiriId?: string | null;
  pola?: Record<string, unknown>;
  ragu?: string[];
}) {
  const [status, kirim, sedang] = useActionState<HasilAksi, FormData>(revisi ? revisiKunjungan : catatKunjungan, {});
  const [isi, setIsi] = useState<IsianAwal>(() =>
    Object.fromEntries(rak.map((p) => [p.produkId, awal?.[p.produkId] ?? { kembali: 0, dibuang: 0 }])),
  );
  const [isiUlangAktif, setIsiUlangAktif] = useState(!revisi);
  const ulang = useIsianTitip(isiUlang, syarat.komisi);
  const [catatan, setCatatan] = useState("");
  const [alasanRevisi, setAlasanRevisi] = useState("");
  const [lokasiSibuk, setLokasiSibuk] = useState(false);
  const permintaan = useIdPermintaan([JSON.stringify(isi), JSON.stringify(ulang.baris.map((b) => [b.jumlah, b.harga])), isiUlangAktif, catatan]);

  const hasil = rak.map((p) => {
    const v = isi[p.produkId];
    const galat = galatKunjungan(p.diantar, v.kembali, v.dibuang);
    const laku = p.diantar - Math.min(v.kembali, p.diantar);
    return {
      p, ...v, galat, laku,
      persen: p.diantar > 0 ? Math.round((laku / p.diantar) * 100) : 0,
      tagihan: tagihanProduk(p, v.kembali),
    };
  });
  const total = hasil.reduce((s, h) => s + h.tagihan, 0);
  const totalLaku = hasil.reduce((s, h) => s + h.laku, 0);
  const totalDiantar = hasil.reduce((s, h) => s + h.p.diantar, 0);
  const ulangDipilih = isiUlangAktif ? ulang.baris.filter((b) => b.jumlah > 0) : [];
  const galatUlang = ulangDipilih.some((b) => b.galat);
  const samaDenganLama = revisi && total === revisi.totalLama && hasil.every((h) => (awal?.[h.p.produkId]?.kembali ?? 0) === h.kembali && (awal?.[h.p.produkId]?.dibuang ?? 0) === h.dibuang);

  const alasan = hasil.some((h) => h.galat)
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
        {revisi && <input type="hidden" name="notaId" value={revisi.notaId} />}
        {revisi && <input type="hidden" name="versi" value={revisi.versi} />}
        {fotoNota && <input type="hidden" name="fotoNota" value={fotoNota} />}
        {tokoMandiriId && <input type="hidden" name="tokoMandiriId" value={tokoMandiriId} />}
        {pola && <input type="hidden" name="polaNota" value={JSON.stringify(pola)} />}

        <section aria-labelledby="judul-hitung" className="grid gap-3">
          <h2 id="judul-hitung" className="text-lg font-bold">1. Hitung yang kembali</h2>
          <p className="-mt-2 text-sm text-redup">Bawa pulang semua yang tidak laku. Laku = diantar − kembali.</p>
          <ul className="grid gap-3">
            {hasil.map((h) => (
              <li key={h.p.produkId} className={gabung("grid gap-3 rounded-2xl p-4", ragu?.includes(h.p.produkId) ? "bg-tunggu-latar" : "bg-white", h.galat && "ring-2 ring-bahaya/40")}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-semibold">{h.p.nama}</p>
                  <p className="shrink-0 text-sm text-redup">diantar <strong className="text-tinta tabular-nums">{h.p.diantar}</strong></p>
                </div>
                <JumlahBarang
                  label="Kembali" nilai={h.kembali} max={h.p.diantar}
                  onChange={(n) => setIsi((s) => ({ ...s, [h.p.produkId]: { kembali: n, dibuang: 0 } }))}
                />
                {ragu?.includes(h.p.produkId) && (
                  <p className="flex items-center gap-1.5 text-[13px] font-semibold text-tunggu"><Ikon nama="peringatan" ukuran={16} />Angka dari foto belum pasti. Cek dengan nota aslinya.</p>
                )}
                {h.galat ? (
                  <p className="flex items-center gap-1.5 text-[13px] font-semibold text-bahaya"><Ikon nama="peringatan" ukuran={16} />{h.galat}</p>
                ) : (
                  <div className="grid gap-1.5">
                    <div className="flex items-baseline justify-between text-sm">
                      <span>Laku <strong className="tabular-nums">{h.laku}</strong> · {h.persen}%</span>
                      <strong className="tabular-nums">{rupiah(h.tagihan)}</strong>
                    </div>
                    <BatangPersen persen={h.persen} />
                  </div>
                )}
                <input type="hidden" name="hitung_produk" value={h.p.produkId} />
                <input type="hidden" name="kembali" value={h.kembali} />
                <input type="hidden" name="dibuang" value={0} />
              </li>
            ))}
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
              <p className="rounded-2xl bg-white p-4 text-sm text-redup">Tidak mengisi ulang. Rak toko kosong setelah kunjungan ini.</p>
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
            <p className="text-redup">Laku {totalLaku} dari {totalDiantar} ({totalDiantar ? Math.round((totalLaku / totalDiantar) * 100) : 0}%)</p>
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
