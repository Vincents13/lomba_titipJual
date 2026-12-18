import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { TombolWa } from "@/components/alur/bersama";
import { Foto, NilaiToko } from "@/components/alur/jelajah";
import { TombolLapor } from "@/components/laporan/tombol-lapor";
import { GaleriGeser } from "@/components/katalog/galeri-geser";
import { LencanaTerverifikasi } from "@/components/ui/lencana-terverifikasi";
import { kelasTombol } from "@/components/ui/gaya";
import { rupiah } from "@/lib/format/angka";
import { LABEL_JENIS_TOKO, LABEL_KAPASITAS_RAK, LABEL_KATEGORI_PRODUK, LABEL_TIPE_PENGUNJUNG, type TipePengunjung } from "@/lib/profil/pilihan";
import { hargaSetorMaks, teksHariBuka } from "@/lib/titip/aturan";
import { ambilPengguna } from "@/server/auth/sesi";
import { detailJelajahToko } from "@/server/alur/jelajah";
import { buatKlienServer } from "@/server/supabase/server";

// Isi detail toko, dipakai di katalog publik (/jelajah/toko/[id]) dan di aplikasi UMKM
// (/umkm/cari/[id]) supaya UMKM tetap di dalam ruang kerjanya. Titip, WA, dan lapor butuh login;
// tamu diarahkan ke /masuk lalu kembali ke toko yang sama.
export async function IsiDetailToko({ id, lapor, kembali, bungkus }: {
  id: string;
  lapor?: string;
  kembali: { href: string; label: string };
  bungkus: (isi: ReactNode) => ReactNode;
}) {
  const [data, pengguna] = await Promise.all([detailJelajahToko(id), ambilPengguna()]);
  if (!data) notFound();
  const { toko: t, nilai, galeri } = data;
  const milikSaya = pengguna?.id === id;
  const noWa = pengguna?.peran && !milikSaya ? (await (await buatKlienServer()).rpc("nomor_wa", { p_pengguna: id })).data : null;
  const komisi = t.komisi_persen ?? 20;
  const syarat: Array<[string, string]> = [
    ["Komisi minimal", `${komisi}% · produk cocok bila harga setornya paling tinggi ${100 - komisi}% dari harga jual (jual ${rupiah(10000)} → setor ≤ ${rupiah(hargaSetorMaks(10000, komisi))})`],
    ["Sisa barang", "Yang masih bagus boleh tetap di rak; yang masa titipnya habis dibawa pulang UMKM"],
    ["Kategori dicari", t.kategori_diterima.map((k) => LABEL_KATEGORI_PRODUK[k]).join(", ") || "Semua"],
    ["Buka", `${teksHariBuka(t.hari_buka)}${t.jam_buka ? `, ${t.jam_buka}` : ""}`],
    ["Pengunjung", t.tipe_pengunjung.map((k) => LABEL_TIPE_PENGUNJUNG[k as TipePengunjung] ?? k).join(", ") || "-"],
    ["Kapasitas rak", t.kapasitas_rak ? LABEL_KAPASITAS_RAK[t.kapasitas_rak] : "-"],
  ];
  const tujuanTitip = `/umkm/titip/${id}`;

  return (
    bungkus(<>
      <Link href={kembali.href} className="inline-flex min-h-11 w-fit items-center text-sm font-semibold text-aksen-tua">← {kembali.label}</Link>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="grid gap-4">
          <section className="overflow-hidden rounded-2xl bg-white">
            {galeri.length > 0 ? (
              <GaleriGeser foto={galeri} nama={t.nama} />
            ) : <Foto url={null} alt="" ikon="toko" className="h-40 w-full" />}
            <div className="grid gap-2 p-4">
              <div className="flex flex-wrap items-center gap-2"><h1 className="text-[28px] leading-9 font-bold">{t.nama}</h1>{t.terverifikasi_pada && <LencanaTerverifikasi />}</div>
              <p className="text-sm text-redup">{LABEL_JENIS_TOKO[t.jenis]} · {[t.alamat, t.kelurahan, t.kota].filter(Boolean).join(", ")}</p>
              {t.keterangan_lokasi && <p className="text-sm">{t.keterangan_lokasi}</p>}
              {t.deskripsi && <p className="text-sm">{t.deskripsi}</p>}
            </div>
          </section>
          <section className="grid gap-2 rounded-2xl bg-white p-4">
            <h2 className="text-lg font-bold">Penilaian dari data titipan</h2>
            <NilaiToko nilai={nilai} />
            <p className="text-[12px] text-samar">Dihitung dari kunjungan 90 hari terakhir yang dikonfirmasi toko. Minimal 5 kunjungan dari 3 UMKM.</p>
          </section>
          <section className="rounded-2xl bg-white p-4">
            <h2 className="mb-1 text-lg font-bold">Ketentuan toko</h2>
            <p className="mb-2 text-sm text-redup">Lama titip dan jadwal bayar kamu tentukan sendiri saat titip pertama. Toko lalu menerima atau menolak.</p>
            <dl className="divide-y divide-garis text-sm">
              {syarat.map(([l, v]) => <div key={l} className="grid gap-1 py-2 sm:grid-cols-[180px_1fr]"><dt className="text-redup">{l}</dt><dd>{v}</dd></div>)}
            </dl>
          </section>
        </div>
        <aside className="grid gap-2 rounded-2xl bg-white p-4 lg:sticky lg:top-20">
          {!t.menerima_titipan ? (
            <p className="rounded-xl bg-tunggu-latar p-3 text-sm text-tunggu">Toko sedang tidak menerima titipan baru.</p>
          ) : pengguna?.peran === "umkm" ? (
            <Link href={tujuanTitip} className={kelasTombol("utama", true)}>Titip ke toko ini</Link>
          ) : !pengguna ? (
            <>
              <Link href={`/masuk?lanjut=${encodeURIComponent(`/jelajah/toko/${id}`)}`} className={kelasTombol("utama", true)}>Masuk untuk titip</Link>
              <Link href="/daftar" className={kelasTombol("garis", true)}>Daftar sebagai UMKM</Link>
            </>
          ) : null}
          <TombolWa noWa={noWa} pesan={`Halo ${t.nama}, saya lihat toko Anda di TitipJual.`} />
          {pengguna?.peran && !milikSaya && <TombolLapor terlaporId={id} nama={t.nama} terbuka={lapor === "1"} />}
        </aside>
      </div>
    </>)
  );
}
