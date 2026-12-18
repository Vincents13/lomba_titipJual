import Link from "next/link";
import { Angka, ChipStatus, Halaman, tglPendek } from "@/components/alur/bersama";
import { Ikon } from "@/components/ui/ikon";
import { KeadaanKosong } from "@/components/ui/keadaan-kosong";
import { PesanSekali } from "@/components/ui/pesan-sekali";
import { gabung, kelasTombol } from "@/components/ui/gaya";
import { rupiah } from "@/lib/format/angka";
import { berandaUmkm } from "@/server/alur/queries";
import { TombolTolakAjakan } from "@/components/kemitraan/ajakan";
import { namaSapaan } from "@/lib/format/sapaan";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Beranda UMKM · TitipJual" };

// Beranda UMKM (SERAH-TERIMA alur E/F): yang perlu dikerjakan hari ini lebih dulu,
// lalu daftar toko dengan tombol Kunjungan dan saran produksi.
export default async function BerandaUmkm({ searchParams }: { searchParams: Promise<{ terkirim?: string; diantar?: string; ajakan?: string }> }) {
  const [data, { terkirim, diantar, ajakan }] = await Promise.all([berandaUmkm(), searchParams]);
  const tugasAmbil = data.toko.filter((t) => t.ambil && t.ambil <= data.hariIni && !t.terbuka);
  const revisi = data.toko.filter((t) => t.terbuka?.status === "disanggah");

  return (
    <Halaman>
      <header>
        <p className="text-sm text-redup">{tglPendek(data.hariIni)}</p>
        <h1 className="text-[28px] leading-9 font-bold">Halo, {namaSapaan(data.nama)}</h1>
      </header>

      {terkirim && <PesanSekali hapus={["terkirim"]}>Titipan terkirim. Toko akan menerima atau menolak titipan pertamamu.</PesanSekali>}
      {diantar && <PesanSekali hapus={["diantar"]}>Pengantaran tercatat.</PesanSekali>}
      {ajakan === "ditolak" && <PesanSekali hapus={["ajakan"]}>Ajakan ditolak. Toko sudah diberi tahu.</PesanSekali>}

      {(tugasAmbil.length > 0 || revisi.length > 0 || data.perluDicek.length > 0 || data.ajakan.length > 0) && (
        <section aria-labelledby="judul-tugas" className="grid gap-2">
          <h2 id="judul-tugas" className="text-lg font-bold">Perlu dikerjakan</h2>
          <ul className="grid gap-2">
            {data.ajakan.map((a) => (
              // Ajakan toko: UMKM memutuskan dulu, terima (lanjut ke form titip) atau tolak.
              <li key={`j-${a.id}`} id={`ajakan-${a.id}`} className="grid scroll-mt-24 gap-3 rounded-2xl bg-hijau-lembut p-4">
                <div className="flex items-start gap-3">
                  <Ikon nama="toko" className="mt-0.5 shrink-0 text-hijau-tua" />
                  <div className="min-w-0 flex-1">
                    <strong className="block">{a.namaToko} mengajakmu titip</strong>
                    <p className="text-sm text-redup">{[a.namaProduk, a.wilayahToko].filter(Boolean).join(" · ")}</p>
                    {a.pesan && <p className="mt-1 text-sm">&ldquo;{a.pesan}&rdquo;</p>}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/umkm/titip/${a.tokoId}?dari=beranda`} className={kelasTombol("utama", false, "min-h-11 px-4 text-sm")}>Terima, titip barang</Link>
                  <Link href={`/umkm/cari/${a.tokoId}`} className={kelasTombol("garis", false, "min-h-11 bg-white px-4 text-sm")}>Lihat toko</Link>
                  <TombolTolakAjakan ajakanId={a.id} namaToko={a.namaToko} />
                </div>
              </li>
            ))}
            {revisi.map((t) => (
              <li key={`r-${t.kemitraanId}`}>
                <Link href={`/umkm/nota/${t.terbuka!.id}?dari=beranda`} className="flex min-h-16 items-center gap-3 rounded-2xl bg-bahaya-latar p-4">
                  <Ikon nama="peringatan" className="text-bahaya-teks" />
                  <span className="flex-1"><strong className="block">{t.nama} minta revisi</strong><span className="text-sm text-redup">Cek alasan toko lalu perbaiki angkanya.</span></span>
                  <Ikon nama="chevronKanan" />
                </Link>
              </li>
            ))}
            {data.perluDicek.map((t) => (
              <li key={`b-${t.notaId}`}>
                <Link href={`/umkm/tagihan/${t.notaId}?dari=beranda`} className="flex min-h-16 items-center gap-3 rounded-2xl bg-info-latar p-4">
                  <Ikon nama="uang" className="text-info" />
                  <span className="flex-1"><strong className="block">{t.pihak} sudah bayar {rupiah(t.total)}</strong><span className="text-sm text-redup">Cek uangnya, lalu tandai diterima.</span></span>
                  <Ikon nama="chevronKanan" />
                </Link>
              </li>
            ))}
            {tugasAmbil.map((t) => (
              <li key={`a-${t.kemitraanId}`}>
                <Link href={`/umkm/kunjungan/${t.kemitraanId}?dari=beranda`} className="flex min-h-16 items-center gap-3 rounded-2xl bg-tunggu-latar p-4">
                  <Ikon nama="kalender" className="text-tunggu" />
                  <span className="flex-1"><strong className="block">Ambil sisa di {t.nama}</strong><span className="text-sm text-redup">Masa titip habis {tglPendek(t.ambil)} · {t.diRak} barang di rak</span></span>
                  <Ikon nama="chevronKanan" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="grid grid-cols-2 gap-2 lg:grid-cols-3">
        <Angka label="Belum dibayar toko" nilai={rupiah(data.piutang)} sub={data.terlambat ? `${data.terlambat} tagihan terlambat` : undefined} nada={data.terlambat ? "buruk" : undefined} />
        <Angka label="Toko aktif" nilai={String(data.toko.filter((t) => t.status === "aktif").length)} />
        <Link href="/umkm/laporan" className="col-span-2 flex min-h-12 items-center justify-between rounded-2xl bg-white p-4 font-semibold text-aksen-tua lg:col-span-1">
          Lihat laporan untung <Ikon nama="chevronKanan" />
        </Link>
      </section>

      <section aria-labelledby="judul-toko" className="grid gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="judul-toko" className="text-lg font-bold">Toko titipanmu</h2>
          <Link href="/umkm/cari" className={kelasTombol("garis", false, "min-h-11 px-3 text-sm")}>
            <Ikon nama="tambah" ukuran={18} /> Titip ke toko baru
          </Link>
        </div>
        {data.toko.length === 0 ? (
          <KeadaanKosong
            ikon="toko"
            judul="Belum ada toko"
            deskripsi="Cari toko di sekitarmu, lihat syaratnya, lalu titipkan produk."
            aksi={<Link href="/umkm/cari" className={kelasTombol("utama")}>Cari toko</Link>}
          />
        ) : (
          <ul className="grid gap-3 lg:grid-cols-2">
            {data.toko.map((t) => {
              const habis = t.ambil && t.ambil <= data.hariIni;
              return (
                <li key={t.kemitraanId} className="grid gap-3 rounded-2xl bg-white p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link href={`/umkm/kemitraan/${t.kemitraanId}?dari=beranda`} className="block truncate font-bold hover:underline">{t.nama}</Link>
                      <p className="text-sm text-redup">
                        {t.mandiri ? "Toko mandiri · " : ""}{t.diRak} barang di rak
                        {t.ambil && <> · ambil <span className={gabung(habis && "font-semibold text-bahaya-teks")}>{tglPendek(t.ambil)}</span></>}
                      </p>
                    </div>
                    {t.status === "diajukan" ? <ChipStatus status="diajukan" /> : t.terbuka ? <ChipStatus status={t.terbuka.status} /> : null}
                  </div>
                  {t.saran !== null && (
                    <p className="flex items-center gap-2 rounded-xl bg-hijau-lembut px-3 py-2 text-sm text-hijau-tua">
                      <Ikon nama="grafik" ukuran={18} />
                      Saran produksi untuk kunjungan berikutnya: <strong className="tabular-nums">{t.saran}</strong> barang
                    </p>
                  )}
                  {/* Nota yang belum dikonfirmasi hanya mengunci produknya sendiri (keputusan 16 Des),
                      jadi Kunjungan tetap bisa dibuka untuk produk lain. */}
                  {t.status === "aktif" && t.diRak > 0 && (
                    <Link href={`/umkm/kunjungan/${t.kemitraanId}?dari=beranda`} className={kelasTombol(t.terbuka ? "garis" : "utama", true)}>Kunjungan</Link>
                  )}
                  {t.status === "aktif" && !t.terbuka && t.diRak === 0 && (
                    <Link href={t.mandiri ? `/umkm/kunjungan/${t.kemitraanId}?dari=beranda` : `/umkm/titip/${t.tokoId}?dari=beranda`} className={kelasTombol("garis", true)}>
                      Antar titipan
                    </Link>
                  )}
                  {t.terbuka && (
                    <Link href={`/umkm/nota/${t.terbuka.id}?dari=beranda`} className={kelasTombol("teks", false, "justify-start px-0")}>
                      Lihat kunjungan terakhir <Ikon nama="chevronKanan" ukuran={18} />
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </Halaman>
  );
}
