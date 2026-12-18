"use client";

import { startTransition, useActionState, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { BatangPersen, JumlahBarang } from "@/components/alur/angka";
import { lengkapiLokasi, useIdPermintaan } from "@/components/alur/kirim";
import { Ikon } from "@/components/ui/ikon";
import { Pesan } from "@/components/ui/pesan";
import { gabung, kelasTombol } from "@/components/ui/gaya";
import { rupiah } from "@/lib/format/angka";
import { NAMA_HARI_PENDEK, bagianTokoPersen, hargaSetorMaks, masaTitipHari, tanggalAmbil, teksJadwalBayar } from "@/lib/titip/aturan";
import { antarTokoMandiri, kirimTitipan, type HasilAksi } from "@/server/alur/actions";
import type { ProdukTitip, SyaratToko } from "@/server/alur/titip";

const FORMAT_TGL = new Intl.DateTimeFormat("id-ID", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
export function tanggalKartu(tanggal: string) {
  const [t, b, h] = tanggal.split("-").map(Number);
  return FORMAT_TGL.format(new Date(Date.UTC(t, b - 1, h)));
}

// Isian titip per produk. Dipakai form titip pertama, antar ke toko mandiri, dan isi ulang.
export function useIsianTitip(produk: ProdukTitip[], komisi: number, awalNol = false) {
  const [isi, setIsi] = useState(() =>
    Object.fromEntries(produk.map((p) => [p.id, { jumlah: awalNol ? 0 : p.jumlahAwal }])),
  );
  // Harga jual dan harga setor sama untuk semua toko (diatur di Produk saya). Komisi toko hanya
  // syarat cocok: produk yang memberi toko kurang dari komisinya tidak bisa dititip ke toko ini.
  const baris = produk.map((p) => {
    const v = isi[p.id];
    const harga = p.hargaSetor;
    const maks = hargaSetorMaks(p.hargaJual, komisi);
    const galat = v.jumlah > 0 && harga > maks
      ? `Toko ini minta komisi minimal ${komisi}%, harga produkmu memberi toko ${bagianTokoPersen(p.hargaJual, harga)}%.`
      : null;
    return { p, ...v, harga, maks, galat };
  });
  return {
    baris,
    ubah(id: string, ubahan: Partial<{ jumlah: number }>) {
      setIsi((s) => ({ ...s, [id]: { ...s[id], ...ubahan } }));
    },
  };
}

export function BarisTitip({
  b, syarat, hariIni, ubah, awalan = "",
}: {
  b: ReturnType<typeof useIsianTitip>["baris"][number];
  syarat: SyaratToko;
  hariIni: string;
  ubah: (id: string, u: Partial<{ jumlah: number }>) => void;
  awalan?: string;
}) {
  const masa = masaTitipHari(syarat.lamaTitip, b.p.masaSimpan);
  const ambil = tanggalAmbil(hariIni, masa, syarat.hariBuka);
  const aktif = b.jumlah > 0;
  return (
    <li className={gabung("grid gap-3 rounded-2xl bg-white p-4", aktif && "ring-2 ring-aksen/20")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold">{b.p.nama}</p>
          <p className="text-sm text-redup">
            Jual {rupiah(b.p.hargaJual)} · setor <strong className="font-semibold text-tinta">{rupiah(b.harga)}</strong> · simpan {b.p.masaSimpan} hari
          </p>
        </div>
        {aktif && !b.galat && (
          <span className="shrink-0 rounded-lg bg-hijau-lembut px-2 py-1 text-xs font-semibold text-hijau-tua">
            Toko {bagianTokoPersen(b.p.hargaJual, b.harga)}%
          </span>
        )}
      </div>
      <JumlahBarang label={`Jumlah (${b.p.satuan})`} nilai={b.jumlah} onChange={(n) => ubah(b.p.id, { jumlah: n })} />
      {b.galat && (
        <p role="alert" className="text-[13px] text-bahaya-teks">
          {b.galat}{" "}
          <Link href={`/umkm/akun/produk/${b.p.id}`} className="font-semibold underline underline-offset-2">Ubah harga di Produk saya</Link>
        </p>
      )}
      {aktif && (
        <p className="flex items-center gap-1.5 text-[13px] text-redup">
          <Ikon nama="kalender" ukuran={16} />
          Masa titip {masa} hari · ambil sisa <strong className="font-semibold text-tinta">{tanggalKartu(ambil)}</strong>
        </p>
      )}
      <input type="hidden" name={`${awalan}produk`} value={b.p.id} />
      <input type="hidden" name={`${awalan}jumlah`} value={b.jumlah} />
    </li>
  );
}

const PILIHAN_LAMA = [3, 5, 7, 14] as const;

// Titip pertama: UMKM menentukan lama titip dan jadwal bayar; toko menerima atau menolaknya.
function PilihKesepakatan({
  lama, setLama, jadwal, setJadwal, hari, setHari,
}: {
  lama: number | null; setLama: (n: number | null) => void;
  jadwal: "tiap_kunjungan" | "mingguan"; setJadwal: (j: "tiap_kunjungan" | "mingguan") => void;
  hari: number; setHari: (n: number) => void;
}) {
  const chip = (aktif: boolean) => gabung(
    "min-h-11 rounded-xl border px-3.5 text-sm font-semibold transition-colors",
    aktif ? "border-aksen bg-aksen text-white" : "border-garis-isian bg-white text-tinta hover:border-aksen",
  );
  return (
    <section aria-labelledby="judul-kesepakatan" className="grid gap-4 rounded-2xl bg-white p-4">
      <div>
        <h2 id="judul-kesepakatan" className="text-lg font-bold">Kesepakatan titip</h2>
        <p className="text-sm text-redup">Kamu yang menentukan. Toko akan menerima atau menolak titipan pertama ini beserta kesepakatannya.</p>
      </div>
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-semibold">Lama titip sebelum sisa diambil</legend>
        <div className="flex flex-wrap gap-2">
          {PILIHAN_LAMA.map((n) => (
            <button key={n} type="button" aria-pressed={lama === n} onClick={() => setLama(n)} className={chip(lama === n)}>{n} hari</button>
          ))}
          <button type="button" aria-pressed={lama === null} onClick={() => setLama(null)} className={chip(lama === null)}>Ikuti masa simpan</button>
        </div>
      </fieldset>
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-semibold">Jadwal bayar dari toko</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {([
            ["tiap_kunjungan", "Tiap kunjungan", "Toko membayar yang laku setiap kamu datang menghitung."],
            ["mingguan", "Mingguan", "Semua kunjungan dalam seminggu dibayar sekaligus di hari tertentu."],
          ] as const).map(([nilai, judul, isi]) => (
            <label key={nilai} className={gabung("flex cursor-pointer gap-3 rounded-xl border p-3", jadwal === nilai ? "border-aksen bg-aksen-lembut" : "border-garis-isian")}>
              <input type="radio" name="pilihJadwal" checked={jadwal === nilai} onChange={() => setJadwal(nilai)} className="mt-1 size-4 accent-aksen" />
              <span><span className="block font-semibold">{judul}</span><span className="block text-[13px] text-redup">{isi}</span></span>
            </label>
          ))}
        </div>
        {jadwal === "mingguan" && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Hari bayar">
            {[1, 2, 3, 4, 5, 6, 7].map((h) => (
              <button key={h} type="button" aria-pressed={hari === h} onClick={() => setHari(h)} className={chip(hari === h)}>{NAMA_HARI_PENDEK[h]}</button>
            ))}
          </div>
        )}
      </fieldset>
    </section>
  );
}

export function FormTitip({
  mode, tujuanId, namaToko, syarat: syaratAwal, produk, hariIni, titipPertama = false,
}: {
  mode: "toko" | "mandiri";
  tujuanId: string;
  namaToko: string;
  syarat: SyaratToko;
  produk: ProdukTitip[];
  hariIni: string;
  titipPertama?: boolean;
}) {
  const [lama, setLama] = useState<number | null>(7);
  const [jadwal, setJadwal] = useState<"tiap_kunjungan" | "mingguan">("tiap_kunjungan");
  const [hari, setHari] = useState(5);
  const syarat: SyaratToko = titipPertama
    ? { ...syaratAwal, lamaTitip: lama, jadwalBayar: jadwal, hariBayar: jadwal === "mingguan" ? hari : null }
    : syaratAwal;
  const [status, kirim, sedang] = useActionState<HasilAksi, FormData>(
    mode === "toko" ? kirimTitipan : antarTokoMandiri, {},
  );
  const { baris, ubah } = useIsianTitip(produk, syarat.komisi, mode === "toko");
  const [catatan, setCatatan] = useState("");
  const [lokasiSibuk, setLokasiSibuk] = useState(false);
  const permintaan = useIdPermintaan([JSON.stringify(baris.map((b) => [b.jumlah, b.harga])), catatan, lama, jadwal, hari]);

  const dipilih = baris.filter((b) => b.jumlah > 0);
  const adaGalat = dipilih.some((b) => b.galat);
  const totalBarang = dipilih.reduce((s, b) => s + b.jumlah, 0);
  const nilaiSetor = dipilih.reduce((s, b) => s + b.jumlah * b.harga, 0);
  const alasan = dipilih.length === 0 ? "Isi jumlah minimal satu produk." : adaGalat ? "Ada produk yang belum cocok dengan komisi toko. Ubah harganya di Produk saya atau kosongkan jumlahnya." : null;
  const sibuk = sedang || lokasiSibuk;
  const ringkasan = useMemo(() => teksJadwalBayar(syarat.jadwalBayar, syarat.hariBayar), [syarat]);

  async function kirimForm(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (alasan || sibuk) return;
    const data = new FormData(e.currentTarget);
    data.set("idPermintaan", permintaan.ambil());
    setLokasiSibuk(true);
    await lengkapiLokasi(data);
    setLokasiSibuk(false);
    startTransition(() => kirim(data));
  }

  return (
    <form onSubmit={kirimForm} className="grid gap-4 pb-28 lg:pb-0">
      <input type="hidden" name={mode === "toko" ? "tokoId" : "kemitraanId"} value={tujuanId} />
      {titipPertama && (
        <>
          <input type="hidden" name="lamaTitip" value={lama ?? ""} />
          <input type="hidden" name="jadwalBayar" value={jadwal} />
          <input type="hidden" name="hariBayar" value={jadwal === "mingguan" ? hari : ""} />
        </>
      )}
      <section className="grid gap-1 rounded-2xl bg-hijau-lembut p-4 text-sm text-hijau-tua">
        <p className="font-semibold">{titipPertama ? `Syarat ${namaToko}` : `Kesepakatan dengan ${namaToko}`}</p>
        <p>
          {mode === "toko" && <>Bagian toko minimal <strong>{syarat.komisi}%</strong></>}
          {!titipPertama && <>{mode === "toko" && " · "}{syarat.lamaTitip ? `lama titip ${syarat.lamaTitip} hari` : "lama titip mengikuti masa simpan"} · {ringkasan}</>}
        </p>
        <p className="text-[13px]">Saat kunjungan, barang yang masih bagus boleh tetap di rak. Barang yang masa titipnya habis dibawa pulang.</p>
      </section>
      {titipPertama && (
        <PilihKesepakatan lama={lama} setLama={setLama} jadwal={jadwal} setJadwal={setJadwal} hari={hari} setHari={setHari} />
      )}

      {produk.length === 0 ? (
        <Pesan jenis="info">Belum ada produk aktif. Tambah produk dulu di Produk saya.</Pesan>
      ) : (
        <ul className="grid gap-3">
          {baris.map((b) => (
            <BarisTitip key={b.p.id} b={b} syarat={syarat} hariIni={hariIni} ubah={ubah} />
          ))}
        </ul>
      )}

      <div className="grid gap-1.5">
        <label htmlFor="catatan" className="text-sm font-semibold">Catatan untuk toko (opsional)</label>
        <input id="catatan" name="catatan" maxLength={500} value={catatan} onChange={(e) => setCatatan(e.currentTarget.value)}
          className="h-12 rounded-xl border border-garis-isian bg-white px-3.5 outline-none focus:ring-2 focus:ring-aksen-tua" />
      </div>

      {status.pesan && <Pesan jenis="galat">{status.pesan}</Pesan>}

      <div className="fixed inset-x-0 di-atas-nav z-20 border-t border-garis bg-white p-3 lg:static lg:rounded-2xl lg:border-0 lg:p-4">
        <div className="mx-auto grid max-w-xl gap-2">
          <div className="flex items-baseline justify-between text-sm">
            <span className="text-redup">{totalBarang} barang · nilai setor</span>
            <strong className="text-lg tabular-nums">{rupiah(nilaiSetor)}</strong>
          </div>
          {totalBarang > 0 && <BatangPersen persen={100} label="Siap dikirim" />}
          <button type="submit" disabled={!!alasan || sibuk} aria-busy={sibuk} className={kelasTombol("utama", true)}>
            {sibuk ? <><Ikon nama="putar" className="animate-spin" />Mengirim…</> : mode === "toko" ? "Kirim titipan" : "Simpan pengantaran"}
          </button>
          {alasan && <p className="text-center text-[13px] text-redup">{alasan}</p>}
        </div>
      </div>
    </form>
  );
}
