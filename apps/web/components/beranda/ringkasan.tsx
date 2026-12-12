import Link from "next/link";
import type { ReactNode } from "react";
import { Ikon, type NamaIkon } from "@/components/ui/ikon";
import { kelasTombol } from "@/components/ui/gaya";
import { rupiah } from "@/lib/format/angka";
import { tanggalPendek } from "@/lib/format/tanggal";
import type { ambilBeranda } from "@/server/beranda/queries";

type Data = Awaited<ReturnType<typeof ambilBeranda>>;
const ZONA = "Asia/Jakarta";
function tanggalLokal(d: Date) {
  const bagian = new Intl.DateTimeFormat("en-CA", { timeZone: ZONA, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(d);
  return ["year", "month", "day"].map(k => bagian.find(p => p.type === k)?.value).join("-");
}
function Panel({ judul, ikon, children }: { judul: string; ikon: NamaIkon; children: ReactNode }) {
  return <section className="min-w-0 rounded-2xl border border-garis bg-white shadow-halus"><div className="flex items-center justify-between gap-3 border-b border-garis p-4"><h2 className="font-bold">{judul}</h2><Ikon nama={ikon} className="shrink-0 text-aksen" /></div>{children}</section>;
}
function Kosong({ isi }: { isi: string }) {
  return <div className="p-6 text-center text-sm text-redup">{isi}</div>;
}
function Baris({ judul, isi, akhir, bahaya = false, href }: { judul: string; isi: string; akhir?: string; bahaya?: boolean; href?: string }) {
  const kelas = "flex flex-wrap items-center justify-between gap-2 border-b border-garis p-4 last:border-b-0";
  const isiBaris = <><div className="min-w-0 flex-1"><p className="break-words text-sm font-semibold">{judul}</p><p className={`mt-1 text-xs ${bahaya ? "text-bahaya" : "text-redup"}`}>{isi}</p></div>{akhir && <span className="text-sm font-bold tabular-nums">{akhir}</span>}{href && <span aria-hidden className="shrink-0 text-lg leading-none text-redup">›</span>}</>;
  return href ? <Link href={href} className={`${kelas} hover:bg-krem focus-visible:bg-krem`}>{isiBaris}</Link> : <div className={kelas}>{isiBaris}</div>;
}
const STATUS = { menunggu_konfirmasi: "Menunggu konfirmasi", disanggah: "Hitungan disanggah", belum_dibayar: "Belum dibayar", dibayar_menurut_toko: "Dibayar menurut toko", bermasalah: "Pembayaran bermasalah", lunas: "Lunas" } as const;
export function RingkasanBeranda({ data, peran }: { data: Data; peran: "umkm" | "toko" }) {
  const umkm = peran === "umkm";
  const sekarang = new Date();
  const hariIni = tanggalLokal(sekarang);
  const besok = tanggalLokal(new Date(sekarang.getTime() + 86400000));
  const jam = Number(new Intl.DateTimeFormat("en-GB", { timeZone: ZONA, hour: "2-digit", hourCycle: "h23" }).format(sekarang));
  const salam = jam < 11 ? "pagi" : jam < 15 ? "siang" : jam < 18 ? "sore" : "malam";
  const tanggal = new Intl.DateTimeFormat("id-ID", { timeZone: ZONA, dateStyle: "full" }).format(sekarang);
  const stok = [...data.stok].sort((a, b) => a.kedaluwarsa.localeCompare(b.kedaluwarsa));
  const prioritas = stok.filter(i => i.kedaluwarsa <= besok);
  const perlu = data.nota.filter(n => umkm ? ["disanggah", "dibayar_menurut_toko", "bermasalah", "menunggu_konfirmasi"].includes(n.status) || (n.status === "belum_dibayar" && n.jatuh_tempo !== null && n.jatuh_tempo <= hariIni) : ["menunggu_konfirmasi", "belum_dibayar", "bermasalah"].includes(n.status));
  const jatuhTempo = data.nota.filter(n => n.status === "belum_dibayar" && n.jatuh_tempo !== null && n.jatuh_tempo <= hariIni);
  function status(n: Data["nota"][number]) {
    if (n.status === "belum_dibayar" && n.jatuh_tempo && n.jatuh_tempo < hariIni) return "Terlambat";
    if (n.status === "belum_dibayar" && n.jatuh_tempo === hariIni) return "Jatuh tempo hari ini";
    return STATUS[n.status];
  }
  return <main className="mx-auto max-w-6xl space-y-5 px-4 py-6 lg:px-8">
    <header className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm text-redup">{tanggal}</p><h1 className="mt-1 text-2xl font-bold lg:text-3xl">Selamat {salam}, {data.nama}</h1></div><Link href={`/${peran}/notifikasi`} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm text-redup hover:text-aksen-tua"><Ikon nama="lonceng" className="text-aksen" />{data.belumDibaca} notifikasi belum dibaca</Link></header>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <div className="rounded-2xl bg-white p-4 shadow-halus"><p className="text-sm text-redup">{umkm ? "Produk aktif" : "Pengajuan masuk"}</p><p className="mt-1 text-2xl font-bold">{umkm ? data.produkAktif : data.pengajuan.length}</p></div>
      <Link href={umkm ? "/umkm/kemitraan" : "/toko/pengajuan"} className="rounded-2xl bg-white p-4 shadow-halus hover:text-aksen-tua"><p className="text-sm text-redup">Mitra aktif</p><p className="mt-1 text-2xl font-bold">{data.aktif}</p><p className="mt-1 text-xs text-aksen-tua">Lihat kemitraan →</p></Link>
      <Link href={umkm ? "/umkm/nota" : "/toko/setoran"} className="col-span-2 min-w-0 rounded-2xl bg-white p-4 shadow-halus hover:text-aksen-tua sm:col-span-1"><p className="text-sm text-redup">{umkm ? "Uang belum diterima" : "Setoran belum lunas"}</p><p className="mt-1 break-words text-2xl font-bold">{rupiah(data.total)}</p><p className="mt-1 text-xs text-redup">{data.jumlahMitraTagihan} mitra · nota terkonfirmasi</p><p className="mt-1 text-xs text-aksen-tua">{umkm ? "Lihat nota →" : "Lihat setoran →"}</p></Link>
    </div>
    {!umkm && <div className="rounded-xl bg-aksen-lembut p-4 text-sm text-aksen-lembut-teks"><strong>{data.menerima ? "Menerima titipan" : "Tidak menerima titipan"}</strong> · Status profil toko saat ini.</div>}
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-4">
        {umkm ? <Panel judul="Prioritas kunjungan" ikon="kalender">
          <p className="px-4 pt-3 text-xs text-redup">Saran berdasarkan kedaluwarsa dan jatuh tempo, bukan jadwal kunjungan yang sudah disepakati.</p>
          {prioritas.length + jatuhTempo.length === 0 ? <Kosong isi="Belum ada titipan hampir kedaluwarsa atau setoran jatuh tempo." /> : <>{prioritas.slice(0, 5).map(i => <Baris key={i.id} judul={i.mitra} isi={`${i.nama} · ${i.kedaluwarsa < hariIni ? "Kedaluwarsa" : i.kedaluwarsa === hariIni ? "Kedaluwarsa hari ini" : "Kedaluwarsa besok"}`} akhir={`${i.sisa} ${i.satuan}`} bahaya href={`/umkm/titipan/${i.kemitraanId}/hitung`} />)}{jatuhTempo.slice(0, 5).map(n => <Baris key={n.id} judul={n.mitra} isi={`${n.nomor} · ${status(n)}`} akhir={rupiah(n.total_tagihan)} bahaya href={`/umkm/nota/${n.id}`} />)}</>}
        </Panel> : <Panel judul="Pengajuan masuk" ikon="surat">{data.pengajuan.length === 0 ? <Kosong isi="Belum ada pengajuan kemitraan." /> : data.pengajuan.slice(0, 5).map(p => <Baris key={p.id} judul={p.nama} isi="Menunggu tanggapan" href={`/toko/pengajuan/${p.id}`} />)}</Panel>}
        <Panel judul={umkm ? "Titipan yang masih tercatat" : "Titipan di rak"} ikon="paket">
          {stok.length === 0 ? <Kosong isi="Belum ada produk titipan yang tercatat di rak." /> : stok.slice(0, 8).map(i => <Baris key={i.id} judul={i.nama} isi={`${i.mitra} · Kedaluwarsa ${tanggalPendek(i.kedaluwarsa)}`} akhir={`${i.sisa} ${i.satuan}`} bahaya={i.kedaluwarsa <= besok} href={`/${peran}/titipan`} />)}
          {stok.length > 8 && <p className="p-4 text-xs text-redup">Menampilkan 8 dari {stok.length} item pengantaran.</p>}
        </Panel>
      </div>
      <div className="min-w-0 space-y-4">
        <Panel judul={`Perlu tindakan (${perlu.length})`} ikon="nota">{perlu.length === 0 ? <Kosong isi="Belum ada nota yang memerlukan perhatian." /> : perlu.slice(0, 8).map(n => <Baris key={n.id} judul={n.nomor} isi={`${n.mitra} · ${status(n)}`} akhir={rupiah(n.total_tagihan)} bahaya={status(n) === "Terlambat" || n.status === "bermasalah"} href={`/${peran}/nota/${n.id}`} />)}</Panel>
        <div className="rounded-2xl bg-white p-4 shadow-halus"><h2 className="mb-3 font-bold">Mulai aktivitas</h2><div className="grid gap-2">{umkm ? <><Link href="/umkm/cari" className={kelasTombol("utama", true)}><Ikon nama="cari" /> Cari toko</Link><Link href="/umkm/akun/produk" className={kelasTombol("garis", true)}><Ikon nama="paket" /> Produk saya</Link></> : <Link href="/toko/cari" className={kelasTombol("utama", true)}><Ikon nama="cari" /> Cari produk UMKM</Link>}<Link href={umkm ? "/umkm/kemitraan" : "/toko/pengajuan"} className={kelasTombol("garis", true)}><Ikon nama="dokumen" /> {umkm ? "Kemitraan saya" : "Pengajuan dan kontrak"}</Link>{umkm ? <Link href="/umkm/toko-mandiri" className={kelasTombol("garis", true)}><Ikon nama="toko" /> Toko mandiri</Link> : <Link href="/toko/profil" className={kelasTombol("garis", true)}><Ikon nama="toko" /> Aturan titipan</Link>}{umkm ? <><Link href="/umkm/titipan/antar" className={kelasTombol("garis", true)}><Ikon nama="kirim" /> Antar barang</Link><Link href="/umkm/titipan" className={kelasTombol("garis", true)}><Ikon nama="nota" /> Hitung sisa</Link></> : <><Link href="/toko/titipan" className={kelasTombol("garis", true)}><Ikon nama="paket" /> Titipan di rak</Link><Link href="/toko/setoran" className={kelasTombol("garis", true)}><Ikon nama="nota" /> Setoran</Link></>}</div></div>
      </div>
    </div>
  </main>;
}
