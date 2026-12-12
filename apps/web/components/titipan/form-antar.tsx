"use client";

import { startTransition, useActionState, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Kartu } from "@/components/ui/kartu";
import { BilahAksi } from "@/components/ui/kerangka";
import { Kolom, Masukan, Pilih, keteranganKolom } from "@/components/ui/kolom";
import { gabung, kelasMasukan, kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { Pesan } from "@/components/ui/pesan";
import { Stepper } from "@/components/ui/stepper";
import { rupiah } from "@/lib/format/angka";
import { tambahHari } from "@/lib/nota";
import type { StatusSuratTitip } from "@/server/titipan/actions";
import type { MitraAntar, ProdukKontrak } from "@/server/titipan/queries";

const MAKS_BARIS = 30;
const formatAngka = new Intl.NumberFormat("id-ID");

type Baris = { kunci: number; produkId: string; jumlah: number; kedaluwarsa: string };

type Props = {
  aksi: (sebelumnya: StatusSuratTitip, formData: FormData) => Promise<StatusSuratTitip>;
  mitra: MitraAntar[];
  mitraAwal: string;
  hariIni: string;
};

type Lokasi = { lat: number; lng: number; akurasi: number };

// GPS gagal, ditolak, atau tidak ada tidak menghalangi: surat tetap dikirim tanpa lokasi.
function ambilLokasi(): Promise<Lokasi | null> {
  return new Promise((selesai) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      selesai(null);
      return;
    }
    // Cadangan bila peramban tidak pernah memanggil balik (misalnya izin dibiarkan menggantung).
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

function barisKosong(kunci: number): Baris {
  return { kunci, produkId: "", jumlah: 1, kedaluwarsa: "" };
}

export function FormAntar({ aksi, mitra, mitraAwal, hariIni }: Props) {
  const [status, kirimAksi, sedangKirim] = useActionState(aksi, {});
  const [mengambilLokasi, setMengambilLokasi] = useState(false);
  const [mitraId, setMitraId] = useState(mitraAwal);
  const [baris, setBaris] = useState<Baris[]>([barisKosong(0)]);
  const [catatan, setCatatan] = useState("");
  const [galatLokal, setGalatLokal] = useState<string>();
  const kunciBerikut = useRef(1);
  const sibuk = sedangKirim || mengambilLokasi;

  // Kode permintaan (id_permintaan) dibuat di peramban, bukan di server: halaman ini bisa
  // dipulihkan dari cache router (tombol Back), dan kode lama akan membuat database
  // mengembalikan surat sebelumnya alih-alih mencatat antaran baru.
  // - Kode yang sama dipakai untuk percobaan ulang dari isian yang sama (misalnya jaringan
  //   putus lalu Simpan ditekan lagi), sehingga tidak terbentuk dua surat.
  // - Kode baru dibuat saat komponen dipasang (efek tidak berjalan di server, jadi tidak ada
  //   selisih server/peramban), setiap kali isian berubah, dan setelah simpan berhasil.
  const idPermintaan = useRef<string | null>(null);
  const sudahKirim = useRef(false);

  useEffect(() => {
    idPermintaan.current = crypto.randomUUID();
  }, [mitraId, baris, catatan]);

  // Kiriman selesai tanpa pesan galat berarti berhasil (biasanya halaman sudah berpindah).
  useEffect(() => {
    if (sedangKirim || !sudahKirim.current) return;
    sudahKirim.current = false;
    if (!status.pesan) idPermintaan.current = crypto.randomUUID();
  }, [sedangKirim, status]);

  const mitraTerpilih = mitra.find((m) => m.id === mitraId);
  const produkAktif = useMemo(() => mitraTerpilih?.produk.filter((p) => p.aktif) ?? [], [mitraTerpilih]);
  const produkPerId = useMemo(() => new Map(produkAktif.map((p) => [p.id, p])), [produkAktif]);
  const semuaNonaktif = mitraTerpilih !== undefined && mitraTerpilih.produk.length > 0 && produkAktif.length === 0;

  const terisi = baris.flatMap((b) => {
    const p = produkPerId.get(b.produkId);
    return p ? [{ ...b, produk: p }] : [];
  });
  const totalUnit = terisi.reduce((jumlah, b) => jumlah + b.jumlah, 0);
  const nilaiSetor = terisi.reduce((jumlah, b) => jumlah + b.jumlah * b.produk.hargaSetor, 0);
  const sudahDipilih = new Set(baris.map((b) => b.produkId).filter(Boolean));
  const bisaTambah = baris.length < MAKS_BARIS && sudahDipilih.size < produkAktif.length && baris.every((b) => b.produkId);

  function ubahBaris(kunci: number, ubah: Partial<Baris>) {
    setBaris((lama) => lama.map((b) => (b.kunci === kunci ? { ...b, ...ubah } : b)));
  }

  function pilihProduk(kunci: number, produkId: string) {
    const p = produkPerId.get(produkId);
    ubahBaris(kunci, { produkId, kedaluwarsa: p ? tambahHari(hariIni, p.masaSimpanHari) : "" });
  }

  // Ganti toko: baris yang produknya tidak ada (atau nonaktif) di kontrak toko baru dikosongkan.
  function gantiMitra(id: string) {
    setMitraId(id);
    const baru = new Set(mitra.find((m) => m.id === id)?.produk.filter((p) => p.aktif).map((p) => p.id) ?? []);
    setBaris((lama) => lama.map((b) => (b.produkId && !baru.has(b.produkId) ? barisKosong(b.kunci) : b)));
  }

  function tambahBaris() {
    if (!bisaTambah) return;
    setBaris((lama) => [...lama, barisKosong(kunciBerikut.current++)]);
  }

  async function kirim(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sibuk) return;
    if (!mitraTerpilih) return setGalatLokal("Pilih toko tujuan.");
    if (baris.some((b) => !b.produkId || !b.kedaluwarsa)) {
      return setGalatLokal("Isi produk, jumlah, dan tanggal kedaluwarsa setiap barang.");
    }
    setGalatLokal(undefined);

    const data = new FormData(e.currentTarget);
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

  const pesanGalat = galatLokal ?? status.pesan;

  const ringkasan = (
    <dl className="grid gap-1.5 text-sm">
      <div className="flex justify-between gap-3">
        <dt className="text-redup">Jumlah produk</dt>
        <dd className="font-semibold tabular-nums">{terisi.length}</dd>
      </div>
      <div className="flex justify-between gap-3">
        <dt className="text-redup">Total unit</dt>
        <dd className="font-semibold tabular-nums">{formatAngka.format(totalUnit)}</dd>
      </div>
      <div className="flex items-baseline justify-between gap-3">
        <dt className="text-redup">Nilai setor</dt>
        <dd className="text-lg font-extrabold tabular-nums">{rupiah(nilaiSetor)}</dd>
      </div>
    </dl>
  );

  // Versi HP dibuat satu baris agar bilah bawah tidak menutupi isian.
  const ringkasanHp = (
    <div className="flex items-baseline justify-between gap-3 text-sm">
      <span className="text-redup tabular-nums">
        {terisi.length} produk · {formatAngka.format(totalUnit)} unit
      </span>
      <span className="text-base font-extrabold tabular-nums">{rupiah(nilaiSetor)}</span>
    </div>
  );

  const tombol = (
    <button type="submit" disabled={sibuk} aria-busy={sibuk} className={kelasTombol("utama", true)}>
      {sibuk ? (
        <>
          <Ikon nama="putar" className="animate-spin" />
          Menyimpan…
        </>
      ) : (
        <>
          <Ikon nama="centang" />
          Simpan surat titip
        </>
      )}
    </button>
  );

  return (
    <form onSubmit={kirim} noValidate className="grid gap-4 lg:grid-cols-5 lg:items-start lg:gap-6">

      <div className="grid gap-4 lg:col-span-3">
        <Kartu className="lg:p-5">
          <Kolom id="kemitraanId" label="Toko tujuan" wajib>
            <Pilih
              {...keteranganKolom("kemitraanId")}
              name="kemitraanId"
              value={mitraId}
              onChange={(e) => gantiMitra(e.target.value)}
              teksKosong="Pilih toko"
              pilihan={mitra.map((m) => ({ nilai: m.id, label: m.nama }))}
            />
          </Kolom>
        </Kartu>

        {semuaNonaktif && (
          <Pesan jenis="info">Semua produk di kontrak ini sedang nonaktif. Aktifkan di Produk saya untuk mengantarnya.</Pesan>
        )}

        {baris.map((b, i) => (
          <BarisProduk
            key={b.kunci}
            urutan={i}
            baris={b}
            produk={produkAktif.filter((p) => p.id === b.produkId || !sudahDipilih.has(p.id))}
            terpilih={produkPerId.get(b.produkId)}
            hariIni={hariIni}
            nonaktif={!mitraTerpilih || produkAktif.length === 0}
            onProduk={(id) => pilihProduk(b.kunci, id)}
            onJumlah={(jumlah) => ubahBaris(b.kunci, { jumlah })}
            onKedaluwarsa={(kedaluwarsa) => ubahBaris(b.kunci, { kedaluwarsa })}
            onHapus={i > 0 ? () => setBaris((lama) => lama.filter((x) => x.kunci !== b.kunci)) : undefined}
          />
        ))}

        <button
          type="button"
          onClick={tambahBaris}
          disabled={!bisaTambah}
          className={kelasTombol("garis", true)}
        >
          <Ikon nama="plus" />
          Tambah produk
        </button>

        <Kartu className="lg:p-5">
          <Kolom id="catatan" label="Catatan (opsional)" petunjuk={`${catatan.length}/500`}>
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

        <div className="flex items-start gap-3 rounded-2xl bg-aksen-lembut p-4 text-aksen-lembut-teks">
          <Ikon nama="pin" className="mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-bold">Lokasi &amp; waktu pengantaran</p>
            <p className="mt-0.5 text-[13px] leading-[18px]">Tercatat otomatis saat surat disimpan.</p>
          </div>
        </div>
      </div>

      {/* HP: ringkasan dan tombol menempel di bawah, di atas navigasi bawah. */}
      <div className="sticky di-atas-nav z-20 -mx-4 lg:hidden">
        <BilahAksi>
          {ringkasanHp}
          {pesanGalat && <Pesan jenis="galat">{pesanGalat}</Pesan>}
          {tombol}
        </BilahAksi>
      </div>

      {/* Laptop: kartu ringkasan menempel di kanan. */}
      <Kartu className="hidden gap-4 lg:sticky lg:top-24 lg:col-span-2 lg:grid lg:p-5">
        <h2 className="text-base font-bold">Ringkasan</h2>
        {ringkasan}
        {pesanGalat && <Pesan jenis="galat">{pesanGalat}</Pesan>}
        {tombol}
      </Kartu>
    </form>
  );
}

function BarisProduk({
  urutan,
  baris,
  produk,
  terpilih,
  hariIni,
  nonaktif,
  onProduk,
  onJumlah,
  onKedaluwarsa,
  onHapus,
}: {
  urutan: number;
  baris: Baris;
  produk: ProdukKontrak[];
  terpilih?: ProdukKontrak;
  hariIni: string;
  nonaktif: boolean;
  onProduk: (id: string) => void;
  onJumlah: (jumlah: number) => void;
  onKedaluwarsa: (tanggal: string) => void;
  onHapus?: () => void;
}): ReactNode {
  const idProduk = `produk-${baris.kunci}`;
  const idKedaluwarsa = `kedaluwarsa-${baris.kunci}`;
  const petunjuk = terpilih ? `Tahan ${terpilih.masaSimpanHari} hari` : undefined;

  return (
    <Kartu className="grid gap-4 lg:p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-bold text-redup">Produk {urutan + 1}</h2>
        {onHapus && (
          <button type="button" onClick={onHapus} className={kelasTombol("teks")}>
            <Ikon nama="silang" ukuran={18} />
            Hapus
          </button>
        )}
      </div>
      <Kolom id={idProduk} label="Produk" petunjuk={petunjuk} wajib>
        <Pilih
          {...keteranganKolom(idProduk, undefined, petunjuk)}
          name="produk"
          value={baris.produkId}
          onChange={(e) => onProduk(e.target.value)}
          disabled={nonaktif}
          teksKosong="Pilih produk"
          pilihan={produk.map((p) => ({ nilai: p.id, label: p.nama }))}
        />
      </Kolom>
      <Stepper label="Jumlah dititip" nilai={baris.jumlah} onChange={onJumlah} min={1} max={100000} name="jumlah" />
      <Kolom id={idKedaluwarsa} label="Tanggal kedaluwarsa" wajib>
        <Masukan
          {...keteranganKolom(idKedaluwarsa)}
          type="date"
          name="kedaluwarsa"
          value={baris.kedaluwarsa}
          min={hariIni}
          onChange={(e) => onKedaluwarsa(e.target.value)}
        />
      </Kolom>
    </Kartu>
  );
}
