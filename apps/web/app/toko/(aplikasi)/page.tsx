import Link from "next/link";
import { Angka, ChipStatus, Halaman, tglJam, tglPendek } from "@/components/alur/bersama";
import { JawabTitipan } from "@/components/alur/jawab-titipan";
import { Ikon } from "@/components/ui/ikon";
import { KeadaanKosong } from "@/components/ui/keadaan-kosong";
import { gabung, kelasTombol } from "@/components/ui/gaya";
import { rupiah } from "@/lib/format/angka";
import { berandaToko } from "@/server/alur/queries";

// Beranda toko (SERAH-TERIMA alur D/G/H): titipan baru, kunjungan untuk dikonfirmasi,
// tagihan yang harus dibayar, dan isi rak beserta tanggal ambil sisa.
export default async function BerandaToko() {
  const data = await berandaToko();
  const kosong = data.titipanBaru.length === 0 && data.menunggu.length === 0 && data.harusBayar.length === 0 && data.rak.length === 0;

  return (
    <Halaman>
      <header>
        <p className="text-sm text-redup">{tglPendek(data.hariIni)}</p>
        <h1 className="text-[28px] leading-9 font-bold">Beranda</h1>
      </header>

      <section className="grid grid-cols-2 gap-2 lg:grid-cols-3">
        <Angka label="Harus disetor" nilai={rupiah(data.hutang)} sub={data.harusBayar.some((t) => t.status === "terlambat") ? "Ada yang terlambat" : undefined} nada={data.harusBayar.some((t) => t.status === "terlambat") ? "buruk" : undefined} />
        <Angka label="Barang di rak" nilai={String(data.rak.reduce((s, r) => s + r.barang, 0))} sub={`${data.rak.length} UMKM`} />
      </section>

      {data.titipanBaru.length > 0 && (
        <section aria-labelledby="judul-baru" className="grid gap-2">
          <h2 id="judul-baru" className="text-lg font-bold">Titipan baru</h2>
          <ul className="grid gap-3 lg:grid-cols-2">
            {data.titipanBaru.map((t) => (
              <li key={t.kemitraanId} className="grid gap-3 rounded-2xl bg-white p-4">
                <div>
                  <Link href={`/toko/cari/${t.umkmId}?asal=beranda`} className="font-bold hover:underline">{t.nama}</Link>
                  <p className="text-sm text-redup">{t.wilayah} · titipan pertama</p>
                </div>
                <ul className="grid gap-1 text-sm">
                  {t.barang.map((b, i) => (
                    <li key={i} className="flex justify-between gap-3 border-t border-garis pt-1 first:border-0 first:pt-0">
                      <span>{b.nama} · {b.jumlah} {b.satuan}</span>
                      <span className="text-right text-redup tabular-nums">jual {rupiah(b.hargaJual)} · setor {rupiah(b.hargaSetor)}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-[13px] text-redup">Ambil sisa {tglPendek(t.barang.map((b) => b.ambil).sort()[0])}. Titipan berikutnya dari UMKM ini langsung tercatat.</p>
                <JawabTitipan kemitraanId={t.kemitraanId} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.menunggu.length > 0 && (
        <section aria-labelledby="judul-konfirmasi" className="grid gap-2">
          <h2 id="judul-konfirmasi" className="text-lg font-bold">Cek hasil kunjungan</h2>
          <ul className="grid gap-2 lg:grid-cols-2">
            {data.menunggu.map((n) => (
              <li key={n.id}>
                <Link href={`/toko/nota/${n.id}`} className={gabung("flex min-h-16 items-center gap-3 rounded-2xl p-4", n.status === "disanggah" ? "bg-white" : "bg-tunggu-latar")}>
                  <span className="min-w-0 flex-1">
                    <strong className="block truncate">{n.nama}</strong>
                    <span className="text-sm text-redup">{tglJam(n.dihitung_pada)} · tagihan {rupiah(n.total_tagihan)}</span>
                  </span>
                  <ChipStatus status={n.status} label={n.status === "disanggah" ? "Menunggu revisi UMKM" : "Perlu dicek"} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.harusBayar.length > 0 && (
        <section aria-labelledby="judul-bayar" className="grid gap-2">
          <div className="flex items-center justify-between">
            <h2 id="judul-bayar" className="text-lg font-bold">Harus dibayar</h2>
            <Link href="/toko/tagihan" className="inline-flex min-h-11 items-center text-sm font-semibold text-aksen-tua">Semua tagihan</Link>
          </div>
          <ul className="grid gap-2 lg:grid-cols-2">
            {data.harusBayar.map((t) => (
              <li key={t.notaId}>
                <Link href={`/toko/tagihan/${t.notaId}`} className="flex min-h-16 items-center gap-3 rounded-2xl bg-white p-4">
                  <span className="min-w-0 flex-1">
                    <strong className="block truncate">{t.pihak}</strong>
                    <span className="text-sm text-redup">jatuh tempo {tglPendek(t.jatuhTempo)}</span>
                  </span>
                  <span className="grid justify-items-end gap-1">
                    <strong className="tabular-nums">{rupiah(t.total)}</strong>
                    <ChipStatus status={t.status} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.rak.length > 0 && (
        <section aria-labelledby="judul-rak" className="grid gap-2">
          <h2 id="judul-rak" className="text-lg font-bold">Di rak sekarang</h2>
          <ul className="grid gap-2 lg:grid-cols-2">
            {data.rak.map((r) => (
              <li key={r.kemitraanId} className="grid gap-1 rounded-2xl bg-white p-4">
                <div className="flex justify-between gap-3">
                  <Link href={`/toko/pengajuan/${r.kemitraanId}`} className="truncate font-bold hover:underline">{r.nama}</Link>
                  <span className="shrink-0 tabular-nums">{r.barang} barang</span>
                </div>
                <p className="text-sm text-redup">{r.produk.join(", ")}</p>
                {r.ambil && (
                  <p className={gabung("flex items-center gap-1.5 text-[13px]", r.ambil <= data.hariIni ? "font-semibold text-bahaya-teks" : "text-redup")}>
                    <Ikon nama="kalender" ukuran={16} /> UMKM mengambil sisa {r.ambil <= data.hariIni ? "hari ini" : tglPendek(r.ambil)}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {kosong && (
        <KeadaanKosong
          ikon="toko"
          judul="Rak masih kosong"
          deskripsi="Lengkapi profil toko supaya UMKM tahu komisi dan kategori yang kamu cari, lalu cari produk untuk diajak titip."
          aksi={<div className="flex flex-wrap justify-center gap-2">
            <Link href="/toko/profil" className={kelasTombol("utama")}>Lengkapi profil toko</Link>
            <Link href="/toko/cari" className={kelasTombol("garis")}>Cari produk</Link>
          </div>}
        />
      )}
    </Halaman>
  );
}
