"use client";

import { startTransition, useActionState, useState, type FormEvent, type ReactNode } from "react";
import { Ikon } from "@/components/ui/ikon";
import { gabung, kelasMasukan, kelasTombol } from "@/components/ui/gaya";
import { Pesan } from "@/components/ui/pesan";
import { IsianTokoMandiri } from "./isian-toko-mandiri";
import { angkaDariTeks } from "@/lib/format/angka";
import {
  JENIS_JATUH_TEMPO,
  LABEL_JENIS_JATUH_TEMPO,
  bagianToko,
  type JenisJatuhTempo,
} from "@/lib/kemitraan/format";
import { periksaHarga } from "@/lib/kemitraan/skema";
import { LABEL_KATEGORI_PRODUK, type KategoriProduk } from "@/lib/profil/pilihan";
import type { StatusKontrak } from "@/server/kemitraan/actions";

export type ProdukForm = {
  id: string;
  nama: string;
  kategori: KategoriProduk;
  hargaJual: number;
  hargaSetor: number;
  terpilih: boolean;
  // Harga di versi yang sedang berlaku, untuk menandai perubahan.
  hargaSetorBerlaku?: number;
};

export type AwalKontrak = {
  jenisJatuhTempo: JenisJatuhTempo;
  jatuhTempoHari: number | null;
  jatuhTempoTanggal: number | null;
  aturanRetur: string;
  catatan: string;
};

type Props = {
  aksi: (sebelumnya: StatusKontrak, formData: FormData) => Promise<StatusKontrak>;
  // Isian tersembunyi, misalnya tokoId atau kemitraanId.
  tersembunyi: Record<string, string>;
  produk: ProdukForm[];
  awal: AwalKontrak;
  kategoriDiterima?: KategoriProduk[];
  denganPesan?: boolean;
  labelKirim: string;
  // Sudut pandang pengisi; menentukan kalimat penjelasan harga setor.
  untuk?: "umkm" | "toko";
  // Form "Catat toko mandiri": tampilkan isian data toko di atas produk.
  denganDataToko?: boolean;
  // Ringkasan yang tampil di bilah aksi bawah, misalnya nama toko tujuan.
  keteranganKirim?: ReactNode;
};

const formatRibuan = new Intl.NumberFormat("id-ID");

type IsianProduk = { terpilih: boolean; hargaJual: string; hargaSetor: string };

function rapikan(nilai: string): string {
  const angka = angkaDariTeks(nilai);
  return angka === undefined ? "" : formatRibuan.format(angka);
}

function Bagian({ judul, keterangan, children }: { judul: string; keterangan?: string; children: ReactNode }) {
  return (
    <section className="grid gap-3 rounded-2xl bg-white p-4 shadow-halus lg:p-5">
      <div>
        <h2 className="text-base font-bold">{judul}</h2>
        {keterangan && <p className="mt-0.5 text-[13px] leading-[18px] text-redup">{keterangan}</p>}
      </div>
      {children}
    </section>
  );
}

function TeksGalat({ id, children }: { id?: string; children?: string }) {
  if (!children) return null;
  return (
    <p id={id} className="flex items-start gap-1.5 text-[13px] leading-[18px] font-medium text-bahaya">
      <Ikon nama="peringatan" ukuran={16} className="mt-px shrink-0" />
      {children}
    </p>
  );
}

// Form kontrak: produk dan harga per produk, jatuh tempo, aturan retur, catatan.
// Isian dikendalikan state agar tidak hilang saat server menolak; form dikirim lewat
// startTransition sehingga React tidak mereset isian.
export function FormKontrak({
  aksi,
  tersembunyi,
  produk,
  awal,
  kategoriDiterima,
  denganPesan = false,
  labelKirim,
  keteranganKirim,
  untuk = "umkm",
  denganDataToko = false,
}: Props) {
  const [status, kirimAksi, sedangKirim] = useActionState(aksi, {});
  const [pilihan, setPilihan] = useState<Record<string, IsianProduk>>(() =>
    Object.fromEntries(
      produk.map((p) => [
        p.id,
        {
          terpilih: p.terpilih,
          hargaJual: formatRibuan.format(p.hargaJual),
          hargaSetor: formatRibuan.format(p.hargaSetor),
        },
      ]),
    ),
  );
  const [jenis, setJenis] = useState<JenisJatuhTempo>(awal.jenisJatuhTempo);
  const [hari, setHari] = useState(awal.jatuhTempoHari ? String(awal.jatuhTempoHari) : "7");
  const [tanggal, setTanggal] = useState(awal.jatuhTempoTanggal ? String(awal.jatuhTempoTanggal) : "25");
  const [aturanRetur, setAturanRetur] = useState(awal.aturanRetur);
  const [catatan, setCatatan] = useState(awal.catatan);
  const [pesan, setPesan] = useState("");

  const galat = status.galat ?? {};
  const jumlahTerpilih = Object.values(pilihan).filter((p) => p.terpilih).length;

  function ubah(id: string, perubahan: Partial<IsianProduk>) {
    setPilihan((lama) => ({ ...lama, [id]: { ...lama[id], ...perubahan } }));
  }

  function kirim(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => kirimAksi(data));
  }

  return (
    <form onSubmit={kirim} noValidate className="grid gap-4">
      {Object.entries(tersembunyi).map(([nama, nilai]) => (
        <input key={nama} type="hidden" name={nama} value={nilai} />
      ))}

      {denganDataToko && (
        <Bagian judul="Data toko" keterangan="Hanya kamu yang bisa melihat catatan ini.">
          <IsianTokoMandiri galat={galat} />
        </Bagian>
      )}

      <Bagian
        judul="Produk yang dititipkan"
        keterangan={
          untuk === "toko"
            ? "Harga setor adalah uang yang kamu setor ke UMKM per produk terjual. Selisihnya menjadi bagianmu."
            : "Harga setor adalah uang yang kamu terima per produk terjual. Selisihnya menjadi bagian toko."
        }
      >
        {produk.length === 0 && (
          <Pesan jenis="info">Belum ada produk aktif. Tambahkan produk dulu sebelum mengajukan titip.</Pesan>
        )}
        <TeksGalat id="produk-galat">{galat.produk}</TeksGalat>
        <ul className="grid gap-2.5">
          {produk.map((p) => {
            const isian = pilihan[p.id];
            const jual = angkaDariTeks(isian.hargaJual);
            const setor = angkaDariTeks(isian.hargaSetor);
            const masalahHarga = isian.terpilih && jual && setor ? periksaHarga(jual, setor) : null;
            const pesanHarga = galat[`harga.${p.id}`] ?? masalahHarga ?? undefined;
            const kategoriCocok = !kategoriDiterima || kategoriDiterima.length === 0 || kategoriDiterima.includes(p.kategori);
            const berubah =
              isian.terpilih && p.hargaSetorBerlaku !== undefined && setor !== undefined && setor !== p.hargaSetorBerlaku;
            return (
              <li
                key={p.id}
                className={gabung(
                  "rounded-xl border-[1.5px] transition-colors",
                  isian.terpilih ? "border-aksen bg-white" : "border-garis bg-white",
                )}
              >
                <label className="flex min-h-14 cursor-pointer items-center gap-3 px-3.5 py-2.5">
                  <input
                    type="checkbox"
                    name="produk"
                    value={p.id}
                    checked={isian.terpilih}
                    onChange={(e) => ubah(p.id, { terpilih: e.currentTarget.checked })}
                    className="size-5 shrink-0 accent-[var(--aksen)]"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold">{p.nama}</span>
                    <span className="block text-[13px] text-redup">{LABEL_KATEGORI_PRODUK[p.kategori]}</span>
                  </span>
                  {berubah && (
                    <span className="rounded-full bg-tunggu-latar px-2 py-0.5 text-[11px] font-bold text-tunggu">
                      Harga berubah
                    </span>
                  )}
                </label>

                {isian.terpilih && (
                  <div className="grid gap-2 border-t border-garis px-3.5 pt-3 pb-3.5">
                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="grid gap-1">
                        <span className="text-[13px] font-semibold">Harga jual</span>
                        <span className="relative">
                          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-redup">
                            Rp
                          </span>
                          <input
                            name={`hargaJual.${p.id}`}
                            inputMode="numeric"
                            autoComplete="off"
                            value={isian.hargaJual}
                            onChange={(e) => ubah(p.id, { hargaJual: rapikan(e.currentTarget.value) })}
                            aria-invalid={pesanHarga ? true : undefined}
                            className={gabung(kelasMasukan, "pl-9")}
                          />
                        </span>
                      </label>
                      <label className="grid gap-1">
                        <span className="text-[13px] font-semibold">Harga setor</span>
                        <span className="relative">
                          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-redup">
                            Rp
                          </span>
                          <input
                            name={`hargaSetor.${p.id}`}
                            inputMode="numeric"
                            autoComplete="off"
                            value={isian.hargaSetor}
                            onChange={(e) => ubah(p.id, { hargaSetor: rapikan(e.currentTarget.value) })}
                            aria-invalid={pesanHarga ? true : undefined}
                            className={gabung(kelasMasukan, "pl-9")}
                          />
                        </span>
                      </label>
                    </div>
                    {pesanHarga ? (
                      <TeksGalat>{pesanHarga}</TeksGalat>
                    ) : (
                      jual !== undefined &&
                      setor !== undefined && (
                        <p className="text-[13px] text-redup">
                          Bagian toko <span className="font-semibold text-tinta">{bagianToko(jual, setor).teks}</span>{" "}
                          per produk terjual
                          {p.hargaSetorBerlaku !== undefined && berubah && (
                            <> · sebelumnya setor Rp{formatRibuan.format(p.hargaSetorBerlaku)}</>
                          )}
                        </p>
                      )
                    )}
                    {!kategoriCocok && (
                      <p className="flex items-start gap-1.5 text-[13px] leading-[18px] font-medium text-tunggu">
                        <Ikon nama="peringatan" ukuran={16} className="mt-px shrink-0" />
                        {LABEL_KATEGORI_PRODUK[p.kategori]} tidak termasuk kategori yang biasa diterima toko ini.
                        Tetap boleh diajukan, toko yang memutuskan.
                      </p>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </Bagian>

      <Bagian judul="Pembayaran" keterangan="Kapan toko menyetor uang hasil penjualan setelah nota terbit.">
        <fieldset className="grid gap-2" aria-describedby={galat.jatuhTempo ? "jatuhTempo-galat" : undefined}>
          <legend className="sr-only">Jatuh tempo</legend>
          <div className="grid grid-cols-3 gap-2">
            {JENIS_JATUH_TEMPO.map((j) => (
              <label
                key={j}
                className={gabung(
                  "flex min-h-12 cursor-pointer items-center justify-center rounded-xl border-[1.5px] px-2 text-center text-[13px] leading-4 font-semibold transition-colors",
                  "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-aksen",
                  jenis === j ? "border-aksen bg-aksen-lembut text-aksen-lembut-teks" : "border-garis bg-white text-tinta",
                )}
              >
                <input
                  type="radio"
                  name="jenisJatuhTempo"
                  value={j}
                  checked={jenis === j}
                  onChange={() => setJenis(j)}
                  className="sr-only"
                />
                {LABEL_JENIS_JATUH_TEMPO[j]}
              </label>
            ))}
          </div>
          {jenis === "h_plus" && (
            <label className="flex items-center gap-2.5 text-sm">
              <span className="shrink-0 font-semibold">Dibayar</span>
              <span className="relative w-28">
                <input
                  name="jatuhTempoHari"
                  inputMode="numeric"
                  value={hari}
                  onChange={(e) => setHari(e.currentTarget.value.replace(/[^0-9]/g, "").slice(0, 2))}
                  aria-invalid={galat.jatuhTempo ? true : undefined}
                  className={gabung(kelasMasukan, "pr-12")}
                />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-redup">
                  hari
                </span>
              </span>
              <span className="text-redup">setelah nota terbit</span>
            </label>
          )}
          {jenis === "tanggal_tetap" && (
            <label className="flex items-center gap-2.5 text-sm">
              <span className="shrink-0 font-semibold">Setiap tanggal</span>
              <select
                name="jatuhTempoTanggal"
                value={tanggal}
                onChange={(e) => setTanggal(e.currentTarget.value)}
                className={gabung(kelasMasukan, "w-24")}
              >
                {Array.from({ length: 28 }, (_, i) => String(i + 1)).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <span className="text-redup">tiap bulan</span>
            </label>
          )}
          {jenis === "saat_kunjungan" && (
            <p className="text-[13px] text-redup">Toko membayar ketika UMKM datang menghitung sisa.</p>
          )}
          <TeksGalat id="jatuhTempo-galat">{galat.jatuhTempo}</TeksGalat>
        </fieldset>
      </Bagian>

      <Bagian judul="Aturan retur" keterangan="Barang rusak atau kedaluwarsa tidak ditagih dan menjadi rugi modal UMKM.">
        <textarea
          name="aturanRetur"
          rows={3}
          maxLength={1000}
          value={aturanRetur}
          onChange={(e) => setAturanRetur(e.currentTarget.value)}
          aria-label="Aturan retur"
          aria-invalid={galat.aturanRetur ? true : undefined}
          className={gabung(kelasMasukan, "min-h-24 py-3 leading-6")}
        />
        <TeksGalat>{galat.aturanRetur}</TeksGalat>
      </Bagian>

      <Bagian judul="Catatan kontrak" keterangan="Opsional. Misalnya letak rak atau jumlah antar per minggu.">
        <textarea
          name="catatan"
          rows={2}
          maxLength={1000}
          value={catatan}
          onChange={(e) => setCatatan(e.currentTarget.value)}
          aria-label="Catatan kontrak"
          className={gabung(kelasMasukan, "min-h-20 py-3 leading-6")}
        />
        <TeksGalat>{galat.catatan}</TeksGalat>
      </Bagian>

      {denganPesan && (
        <Bagian judul="Pesan untuk toko" keterangan="Opsional. Muncul di percakapan pengajuan ini.">
          <textarea
            name="pesan"
            rows={3}
            maxLength={2000}
            value={pesan}
            onChange={(e) => setPesan(e.currentTarget.value)}
            placeholder="Halo, saya ingin menitipkan produk di toko Anda."
            aria-label="Pesan untuk toko"
            className={gabung(kelasMasukan, "min-h-24 py-3 leading-6")}
          />
          <TeksGalat>{galat.pesan}</TeksGalat>
        </Bagian>
      )}

      <div className="sticky di-atas-nav z-20 -mx-4 grid gap-2 border-t border-garis bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:static lg:mx-0 lg:flex lg:items-center lg:justify-between lg:rounded-2xl lg:border-0 lg:p-4 lg:shadow-halus">
        {status.pesan && (
          <Pesan jenis="galat" className="lg:flex-1">
            {status.pesan}
          </Pesan>
        )}
        {!status.pesan && (
          <p className="text-[13px] text-redup lg:flex-1">
            {jumlahTerpilih} produk dipilih{keteranganKirim ? <> · {keteranganKirim}</> : null}
          </p>
        )}
        <button
          type="submit"
          disabled={sedangKirim || produk.length === 0}
          className={kelasTombol("utama", true, "lg:w-auto lg:min-w-52")}
        >
          {sedangKirim ? (
            <>
              <Ikon nama="putar" className="animate-spin" />
              Mengirim…
            </>
          ) : (
            <>
              <Ikon nama="panahKanan" />
              {labelKirim}
            </>
          )}
        </button>
      </div>
    </form>
  );
}
