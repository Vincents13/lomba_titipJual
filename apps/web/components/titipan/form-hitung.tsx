"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { Kartu } from "@/components/ui/kartu";
import { BilahAksi } from "@/components/ui/kerangka";
import { Kolom, Masukan, keteranganKolom } from "@/components/ui/kolom";
import { gabung, kelasMasukan, kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { LencanaStatus } from "@/components/ui/lencana-status";
import { Pesan } from "@/components/ui/pesan";
import { Stepper } from "@/components/ui/stepper";
import { rupiah } from "@/lib/format/angka";
import { GalatNota, bagiKePengantaran, ringkasNota, type BarisNota } from "@/lib/nota";
import type { StatusHitungSisa } from "@/server/titipan/actions";
import type { ProdukHitung } from "@/server/titipan/queries";
import { RakHitung } from "./rak-hitung";

const formatAngka = new Intl.NumberFormat("id-ID");

type Isian = { sisa: number; retur: number; ditarik: number; tampilDitarik: boolean };

type IsianAwal = { sisa: number; retur: number; ditarik: number };

// Mode "hitung" (bawaan): hitung sisa baru dari halaman titipan, dengan GPS dan catatan.
// Mode "revisi": versi baru nota yang menunggu konfirmasi atau disanggah. Nilai awal dari
// isian versi berlaku, tanpa GPS dan catatan, dengan alasan revisi wajib.
type Props = {
  aksi: (sebelumnya: StatusHitungSisa, formData: FormData) => Promise<StatusHitungSisa>;
  namaToko: string;
  produk: ProdukHitung[];
} & (
  | { mode?: "hitung"; kemitraanId: string }
  | {
      mode: "revisi";
      notaId: string;
      nomor: string;
      versi: number;
      isianAwal: Record<string, IsianAwal>;
      totalSebelumnya: number;
      // Ditampilkan di bawah kepala, misalnya alasan sanggahan toko.
      sebelumForm?: ReactNode;
    }
);

type Lokasi = { lat: number; lng: number; akurasi: number };

// Sama dengan form antar: GPS gagal, ditolak, atau tidak ada tidak menghalangi pengiriman.
function ambilLokasi(): Promise<Lokasi | null> {
  return new Promise((selesai) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      selesai(null);
      return;
    }
    const cadangan = setTimeout(() => selesai(null), 9000);
    navigator.geolocation.getCurrentPosition(
      (posisi) => {
        clearTimeout(cadangan);
        selesai({ lat: posisi.coords.latitude, lng: posisi.coords.longitude, akurasi: posisi.coords.accuracy });
      },
      () => {
        clearTimeout(cadangan);
        selesai(null);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 },
    );
  });
}

function dititipDari(p: ProdukHitung): number {
  return p.item.reduce((jumlah, i) => jumlah + i.sisaAwal, 0);
}

export function FormHitung(props: Props) {
  const { aksi, namaToko, produk } = props;
  const revisi = props.mode === "revisi" ? props : null;
  const [status, kirimAksi, sedangKirim] = useActionState(aksi, {});
  const [mengambilLokasi, setMengambilLokasi] = useState(false);
  const [aktif, setAktif] = useState(0);
  // Revisi: semua produk sudah pernah dihitung, jadi tidak ada tab "Belum dicek".
  const [dicek, setDicek] = useState<Set<string>>(
    () => new Set((revisi ? produk : produk.slice(0, 1)).map((p) => p.id)),
  );
  // Hitung: sisa = semua yang dititip, artinya belum ada yang laku. Revisi: isian versi berlaku.
  const [isian, setIsian] = useState<Record<string, Isian>>(() =>
    Object.fromEntries(
      produk.map((p) => {
        const awal = revisi?.isianAwal[p.id];
        return [
          p.id,
          awal
            ? { ...awal, tampilDitarik: awal.ditarik > 0 }
            : { sisa: dititipDari(p), retur: 0, ditarik: 0, tampilDitarik: false },
        ];
      }),
    ),
  );
  const [catatan, setCatatan] = useState("");
  const [alasan, setAlasan] = useState("");
  const sibuk = sedangKirim || mengambilLokasi;

  // id_permintaan: pola sama dengan form antar (lihat komentar di form-antar.tsx).
  const idPermintaan = useRef<string | null>(null);
  const sudahKirim = useRef(false);
  const tabRef = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    idPermintaan.current = crypto.randomUUID();
  }, [isian, catatan]);

  useEffect(() => {
    if (sedangKirim || !sudahKirim.current) return;
    sudahKirim.current = false;
    if (!status.pesan) idPermintaan.current = crypto.randomUUID();
  }, [sedangKirim, status]);

  const p = produk[aktif];
  const isi = isian[p.id];
  const dititip = dititipDari(p);
  const belumDicek = produk.filter((x) => !dicek.has(x.id)).length;

  // Pratinjau memakai rumus bersama lib/nota; hasil yang disimpan dihitung ulang database.
  const galat: string[] = [];
  const baris: BarisNota[] = [];
  for (const x of produk) {
    const v = isian[x.id];
    try {
      baris.push(...bagiKePengantaran(x.item, { sisaAkhir: v.sisa, retur: v.retur, ditarik: v.ditarik }));
    } catch (e) {
      if (e instanceof GalatNota) galat.push(`${x.nama}: ${e.message}`);
      else throw e;
    }
  }
  const { terjual, totalTagihan } = ringkasNota(baris);
  const hargaLaku = new Set(baris.filter((b) => b.laku > 0).map((b) => b.hargaSetor));
  const hargaUnik = hargaLaku.size > 0 ? hargaLaku : new Set(baris.map((b) => b.hargaSetor));
  const satuHarga = hargaUnik.size === 1 ? [...hargaUnik][0] : null;
  const satuanUnik = new Set(produk.map((x) => x.satuan));
  const satuanTotal = satuanUnik.size === 1 ? [...satuanUnik][0] : "unit";
  const teksTotal = satuHarga !== null
    ? `${formatAngka.format(terjual)} × ${rupiah(satuHarga)} = ${rupiah(totalTagihan)}`
    : rupiah(totalTagihan);
  // Revisi: tombol aktif hanya bila ada angka yang berubah dari versi berlaku.
  const samaDenganBerlaku =
    revisi !== null &&
    produk.every((x) => {
      const a = revisi.isianAwal[x.id];
      const v = isian[x.id];
      return a !== undefined && a.sisa === v.sisa && a.retur === v.retur && a.ditarik === v.ditarik;
    });
  const tanpaAlasan = revisi !== null && alasan.trim() === "";

  function ubah(ubahan: Partial<Isian>) {
    setIsian((lama) => ({ ...lama, [p.id]: { ...lama[p.id], ...ubahan } }));
  }

  function bukaTab(i: number) {
    setAktif(i);
    setDicek((lama) => new Set(lama).add(produk[i].id));
  }

  function tombolTab(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const arah = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (arah === 0) return;
    e.preventDefault();
    const tujuan = (i + arah + produk.length) % produk.length;
    bukaTab(tujuan);
    tabRef.current[tujuan]?.focus();
  }

  async function kirim(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sibuk || belumDicek > 0 || galat.length > 0 || samaDenganBerlaku || tanpaAlasan) return;

    const data = new FormData();
    for (const x of produk) {
      data.append("produk", x.id);
      data.append("sisa_akhir", String(isian[x.id].sisa));
      data.append("retur", String(isian[x.id].retur));
      data.append("ditarik", String(isian[x.id].ditarik));
      // Total di rak saat form dibuka; server menolak bila rak sudah berubah (mode hitung).
      if (!revisi) data.append("dititip", String(dititipDari(x)));
    }

    // Revisi: tanpa GPS dan id_permintaan; versi yang dikirim mencegah revisi ganda.
    if (revisi) {
      data.set("notaId", revisi.notaId);
      data.set("versi", String(revisi.versi));
      data.set("alasan", alasan);
      startTransition(() => kirimAksi(data));
      return;
    }

    if (props.mode !== "revisi") data.set("kemitraanId", props.kemitraanId);
    data.set("catatan", catatan);
    idPermintaan.current ??= crypto.randomUUID();
    data.set("idPermintaan", idPermintaan.current);

    setMengambilLokasi(true);
    const lokasi = await ambilLokasi();
    setMengambilLokasi(false);
    if (lokasi) {
      data.set("lat", String(lokasi.lat));
      data.set("lng", String(lokasi.lng));
      data.set("akurasi", String(lokasi.akurasi));
    }
    sudahKirim.current = true;
    startTransition(() => kirimAksi(data));
  }

  const pesanGalat = [...galat, ...(status.pesan ? [status.pesan] : [])];
  const nonaktif = sibuk || belumDicek > 0 || galat.length > 0 || samaDenganBerlaku || tanpaAlasan;

  const tombol = (
    <>
      {pesanGalat.map((teks) => (
        <Pesan key={teks} jenis="galat">
          {teks}
        </Pesan>
      ))}
      {belumDicek > 0 && (
        <p className="text-center text-[13px] font-medium text-redup">Cek semua produk dulu ({belumDicek} belum)</p>
      )}
      {samaDenganBerlaku && (
        <p className="text-center text-[13px] font-medium text-redup">Ubah angka dulu untuk merevisi.</p>
      )}
      <button type="submit" disabled={nonaktif} aria-busy={sibuk} className={kelasTombol("utama", true)}>
        {sibuk ? (
          <>
            <Ikon nama="putar" className="animate-spin" />
            Mengirim…
          </>
        ) : (
          <>
            <Ikon nama="kirim" />
            {revisi ? "Kirim revisi ke toko" : "Kirim ke toko untuk konfirmasi"}
          </>
        )}
      </button>
    </>
  );

  const rak = (
    <RakHitung
      nama={p.nama}
      satuan={p.satuan}
      dititip={dititip}
      sisa={isi.sisa}
      retur={isi.retur}
      ditarik={isi.ditarik}
    />
  );

  return (
    <form onSubmit={kirim} noValidate className="grid gap-4 lg:grid-cols-5 lg:items-start lg:gap-6">
      <header className="lg:col-span-5">
        {revisi ? (
          <p className="text-[13px] font-bold text-aksen-tua">
            {revisi.nomor} · {namaToko}
          </p>
        ) : (
          <p className="text-[13px] font-bold text-aksen-tua">
            {namaToko}
            <span className="hidden lg:inline"> · {p.nama}</span>
          </p>
        )}
        <h1 className="mt-0.5 text-2xl leading-8 font-bold tracking-[-0.3px]">
          {revisi ? "Revisi hitungan" : "Hitung sisa"}
        </h1>
      </header>

      {revisi?.sebelumForm && <div className="lg:col-span-5">{revisi.sebelumForm}</div>}

      <div className="grid gap-4 lg:col-span-3">
        {produk.length > 1 && (
          <div role="tablist" aria-label="Produk di rak" className="-mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0">
            {produk.map((x, i) => {
              const dipilih = i === aktif;
              return (
                <button
                  key={x.id}
                  ref={(el) => {
                    tabRef.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`tab-${x.id}`}
                  aria-selected={dipilih}
                  aria-controls="panel-produk"
                  tabIndex={dipilih ? 0 : -1}
                  onClick={() => bukaTab(i)}
                  onKeyDown={(e) => tombolTab(e, i)}
                  className={gabung(
                    "flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm transition-colors",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen",
                    dipilih
                      ? "border-aksen bg-aksen-lembut font-semibold text-aksen-lembut-teks"
                      : "border-garis bg-white font-medium text-tinta hover:bg-krem",
                  )}
                >
                  {x.nama}
                  {!dicek.has(x.id) && <LencanaStatus jenis="tunggu">Belum dicek</LencanaStatus>}
                </button>
              );
            })}
          </div>
        )}

        <div
          id="panel-produk"
          role={produk.length > 1 ? "tabpanel" : undefined}
          aria-labelledby={produk.length > 1 ? `tab-${p.id}` : undefined}
          className="grid gap-4"
        >
          <Kartu className="flex items-center justify-between gap-3 lg:p-5">
            <span className="text-sm font-semibold">Dititip</span>
            <span className="text-right">
              <span className="block text-base font-bold tabular-nums">
                {formatAngka.format(dititip)} {p.satuan}
              </span>
              <span className="flex items-center justify-end gap-1 text-[13px] text-redup">
                <Ikon nama="gembok" ukuran={14} />
                Terkunci
              </span>
            </span>
          </Kartu>

          <Kartu className="lg:p-5">
            <Stepper
              key={`sisa-${p.id}`}
              label="Sisa di rak"
              nilai={isi.sisa}
              onChange={(sisa) => ubah({ sisa })}
              min={0}
              max={dititip - isi.retur - isi.ditarik}
            />
          </Kartu>

          <Kartu className="lg:p-5">
            <Stepper
              key={`retur-${p.id}`}
              label="Retur"
              nilai={isi.retur}
              onChange={(retur) => ubah({ retur })}
              min={0}
              max={dititip - isi.sisa - isi.ditarik}
            />
          </Kartu>

          {isi.tampilDitarik ? (
            <Kartu className="lg:p-5">
              <Stepper
                key={`ditarik-${p.id}`}
                label="Ditarik"
                nilai={isi.ditarik}
                onChange={(ditarik) => ubah({ ditarik })}
                min={0}
                max={dititip - isi.sisa - isi.retur}
              />
            </Kartu>
          ) : (
            <button
              type="button"
              onClick={() => ubah({ tampilDitarik: true })}
              className={kelasTombol("teks", false, "justify-self-start")}
            >
              Ada barang yang ditarik?
            </button>
          )}

          {/* HP: rak di bawah stepper. Laptop: rak di kolom kanan. */}
          <div className="lg:hidden">{rak}</div>
        </div>

        {revisi ? (
          <Kartu className="lg:p-5">
            <Kolom
              id="alasan"
              label="Alasan revisi"
              wajib
              petunjuk="Alasan ini dikirim ke toko dan tersimpan di riwayat nota."
            >
              <Masukan
                {...keteranganKolom("alasan", undefined, "Alasan ini dikirim ke toko dan tersimpan di riwayat nota.")}
                name="alasan"
                value={alasan}
                onChange={(e) => setAlasan(e.target.value)}
                maxLength={500}
                required
              />
            </Kolom>
          </Kartu>
        ) : (
          <>
            <div className="flex items-start gap-3 rounded-2xl bg-aksen-lembut p-4 text-aksen-lembut-teks">
              <Ikon nama="pin" className="mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-bold">Lokasi &amp; waktu kunjungan</p>
                <p className="mt-0.5 text-[13px] leading-[18px]">Tercatat otomatis saat dikirim.</p>
              </div>
            </div>

            <Kartu className="lg:p-5">
              <Kolom id="catatan" label="Catatan kunjungan (opsional)" petunjuk={`${catatan.length}/500`}>
                <textarea
                  {...keteranganKolom("catatan", undefined, `${catatan.length}/500`)}
                  name="catatan"
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  maxLength={500}
                  rows={3}
                  className={gabung(kelasMasukan, "min-h-24 py-3")}
                />
              </Kolom>
            </Kartu>
          </>
        )}
      </div>

      {/* HP: ringkasan dan tombol menempel di atas navigasi bawah (frame 06). */}
      <div className="sticky bottom-[calc(3.75rem+max(0.25rem,env(safe-area-inset-bottom)))] z-20 -mx-4 lg:hidden">
        <BilahAksi>
          <div className="grid gap-0.5">
            {produk.length > 1 && <p className="text-[13px] text-redup">{produk.length} produk</p>}
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm text-redup">
                Terjual <span className="text-base font-bold text-tinta tabular-nums">{formatAngka.format(terjual)}</span>
              </span>
              <span className="text-base font-extrabold tabular-nums">{teksTotal}</span>
            </div>
            {revisi && (
              <p className="text-right text-[13px] text-redup tabular-nums">Sebelumnya {rupiah(revisi.totalSebelumnya)}</p>
            )}
          </div>
          {tombol}
        </BilahAksi>
      </div>

      {/* Laptop: rak, ringkasan, dan tombol di kolom kanan. */}
      <div className="hidden gap-4 lg:sticky lg:top-24 lg:col-span-2 lg:grid">
        {rak}
        <Kartu className="grid gap-1 lg:p-5">
          {produk.length > 1 && <p className="text-[13px] text-redup">{produk.length} produk</p>}
          <p className="text-sm text-redup">Terjual</p>
          <p className="text-2xl font-extrabold tabular-nums">
            {formatAngka.format(terjual)} {satuanTotal}
          </p>
          <p className="text-sm font-semibold tabular-nums">{teksTotal}</p>
          {revisi && (
            <p className="text-[13px] text-redup tabular-nums">Sebelumnya {rupiah(revisi.totalSebelumnya)}</p>
          )}
        </Kartu>
        {tombol}
      </div>
    </form>
  );
}
