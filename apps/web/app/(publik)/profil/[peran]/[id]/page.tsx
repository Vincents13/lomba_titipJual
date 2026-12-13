import Link from "next/link";
import { notFound } from "next/navigation";
import { Logo } from "@/components/ui/logo";
import { Ikon } from "@/components/ui/ikon";
import { LencanaTerverifikasi } from "@/components/ui/lencana-terverifikasi";
import { kelasTombol } from "@/components/ui/gaya";
import { rupiah } from "@/lib/format/angka";
import { LABEL_KATEGORI_PRODUK, LABEL_JENIS_TOKO, LABEL_JADWAL_SETOR, LABEL_KAPASITAS_RAK, LABEL_TIPE_PENGUNJUNG, type TipePengunjung } from "@/lib/profil/pilihan";
import { teksReputasi } from "@/lib/reputasi/format";
import { ambilPengguna } from "@/server/auth/sesi";
import { TombolLapor } from "@/components/laporan/tombol-lapor";
import { profilPublikUmkm, profilPublikToko, UKURAN_KATALOG_PUBLIK } from "@/server/profil/publik";

export default async function HalamanProfilPublik({ params, searchParams }: {
  params: Promise<{ peran: string; id: string }>;
  searchParams: Promise<{ halaman?: string; lapor?: string }>;
}) {
  const { peran, id } = await params;
  if (peran !== "umkm" && peran !== "toko") notFound();
  const pengguna = await ambilPengguna();
  const q = await searchParams;
  const halaman = Math.max(1, Math.min(10000, Math.floor(Number(q.halaman) || 1)));
  const kembali = pengguna?.peran === "toko" ? "/toko/cari" : pengguna?.peran === "umkm" ? "/umkm/cari" : "/";
  const milikSaya = pengguna?.id === id;
  // Laporan butuh akun UMKM/toko (RPC laporkan_profil menolak tamu dan akun tanpa peran).
  const lapor = pengguna?.peran && !milikSaya ? { terbuka: q.lapor === "1" } : null;
  return <div className="min-h-screen bg-krem" data-peran={peran}>
    <header className="border-b border-garis bg-white"><div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3"><Link href="/"><Logo kecil /></Link><Link href={milikSaya ? `/${peran}/akun` : kembali} className={kelasTombol("teks")}>← {milikSaya ? "Akun saya" : pengguna?.peran ? "Pencarian" : "Beranda"}</Link></div></header>
    <main className="mx-auto grid max-w-5xl gap-4 px-4 py-6 lg:px-8">
      {peran === "umkm" ? <ProfilUmkm id={id} halaman={halaman} lapor={lapor} /> : <ProfilToko id={id} bolehAjukan={pengguna?.peran === "umkm"} lapor={lapor} />}
      <p className="text-center text-xs text-redup">Profil publik TitipJual. Harga final dan aturan kerja sama mengikuti kontrak.</p>
    </main>
  </div>;
}

type Lapor = { terbuka: boolean } | null;

async function ProfilUmkm({ id, halaman, lapor }: { id: string; halaman: number; lapor: Lapor }) {
  const hasil = await profilPublikUmkm(id, halaman);
  if (!hasil) notFound();
  const { profil, produk, total, merintis, reputasi } = hasil;
  const terakhir = Math.max(1, Math.ceil(total / UKURAN_KATALOG_PUBLIK));
  return <>
    <section className="grid gap-3 rounded-2xl bg-white p-5 shadow-halus">
      <p className="text-sm font-semibold text-aksen-tua">Profil publik UMKM</p>
      <h1 className="break-words text-2xl font-bold">{profil.nama_usaha}</h1>
      {profil.terverifikasi_pada && <LencanaTerverifikasi />}
      <p className="text-sm text-redup">{[profil.kelurahan, profil.kota].filter(Boolean).join(", ")}</p>
      {merintis && <span className="w-fit rounded-md bg-aksen-lembut px-2 py-1 text-sm font-semibold text-aksen-tua">Sedang Merintis</span>}
      {profil.deskripsi && <p className="break-words text-sm">{profil.deskripsi}</p>}
      <div className="grid grid-cols-2 gap-3 border-t border-garis pt-3"><div><p className="text-xs text-redup">Produk aktif</p><p className="text-xl font-bold">{total}</p></div><div><p className="text-xs text-redup">Reputasi</p><p className="font-semibold">{teksReputasi(reputasi, "umkm")}</p></div></div>
    </section>
    <h2 className="text-lg font-bold">Katalog produk</h2>
    {!produk.length && <p className="rounded-2xl bg-white p-6 text-center text-sm text-redup">{total ? "Tidak ada produk di halaman ini." : "Belum ada produk aktif."}</p>}
    <div className="grid gap-3 sm:grid-cols-2">{produk.map(p => <article key={p.id} className="min-w-0 rounded-2xl bg-white p-4 shadow-halus">
      <div className="flex items-start gap-3">{p.fotoUrl ? <img src={p.fotoUrl} alt={`Foto ${p.nama}`} loading="lazy" className="size-20 shrink-0 rounded-xl object-cover" /> : <div className="grid size-20 shrink-0 place-items-center rounded-xl bg-krem text-redup"><Ikon nama="paket" ukuran={28}/></div>}
      <div className="min-w-0 space-y-1"><h3 className="break-words font-bold">{p.nama}</h3><p className="text-sm font-semibold">{rupiah(p.harga_jual)}/{p.satuan}</p><p className="text-xs text-redup">{LABEL_KATEGORI_PRODUK[p.kategori]} · Tahan {p.masa_simpan_hari} hari</p></div></div>
      {p.deskripsi && <p className="mt-3 break-words text-sm text-redup">{p.deskripsi}</p>}
      <p className="mt-3 border-t border-garis pt-3 text-sm">Harga setor standar <strong>{rupiah(p.harga_setor_standar)}</strong>/{p.satuan}</p>
      <p className="mt-2 break-words text-xs text-redup">PIRT: {p.no_pirt || "Belum dicantumkan"} · Halal: {p.sertifikat_halal || "Belum dicantumkan"}</p>
    </article>)}</div>
    {(terakhir > 1 || halaman > 1) && <nav aria-label="Halaman katalog" className="flex flex-wrap items-center justify-between gap-2">{halaman > 1 && <Link href={`?halaman=${Math.min(halaman-1, terakhir)}`} className={kelasTombol("garis")}>Sebelumnya</Link>}<p className="text-sm text-redup">Halaman {halaman} dari {terakhir}</p>{halaman < terakhir && <Link href={`?halaman=${halaman+1}`} className={kelasTombol("garis")}>Berikutnya</Link>}</nav>}
    {lapor && <TombolLapor terlaporId={id} nama={profil.nama_usaha} terbuka={lapor.terbuka} />}
  </>;
}

async function ProfilToko({ id, bolehAjukan, lapor }: { id: string; bolehAjukan: boolean; lapor: Lapor }) {
  const hasil = await profilPublikToko(id);
  if (!hasil) notFound();
  const { profil: t, fotoUrl, reputasi } = hasil;
  const aturan = [
    ["Kategori diterima", t.kategori_diterima.map(k => LABEL_KATEGORI_PRODUK[k]).join(", ")],
    ["Komisi acuan", t.komisi_persen == null ? null : `${t.komisi_persen}%`],
    ["Jadwal setor", t.jadwal_setor ? LABEL_JADWAL_SETOR[t.jadwal_setor] : null],
    ["Kapasitas rak", t.kapasitas_rak ? LABEL_KAPASITAS_RAK[t.kapasitas_rak] : null],
    ["Jam buka", t.jam_buka], ["Pengunjung", t.tipe_pengunjung.map(k => LABEL_TIPE_PENGUNJUNG[k as TipePengunjung] ?? k).join(", ")], ["Aturan retur", t.aturan_retur],
  ];
  return <>
    <section className="overflow-hidden rounded-2xl bg-white shadow-halus">
      {fotoUrl ? <img src={fotoUrl} alt={`Foto ${t.nama}`} className="h-52 w-full object-cover"/> : <div className="grid h-40 place-items-center bg-garis text-redup"><Ikon nama="toko" ukuran={40}/></div>}
      <div className="grid gap-2 p-5"><p className="text-sm font-semibold text-aksen-tua">Profil publik toko</p><h1 className="break-words text-2xl font-bold">{t.nama}</h1>{t.terverifikasi_pada && <LencanaTerverifikasi />}<p className="text-sm text-redup">{LABEL_JENIS_TOKO[t.jenis]} · {[t.alamat,t.kelurahan,t.kota].filter(Boolean).join(", ")}</p>{t.keterangan_lokasi && <p className="text-sm">{t.keterangan_lokasi}</p>}
      <div className="flex flex-wrap gap-2"><span className="rounded-md bg-aksen-lembut px-2 py-1 text-xs font-semibold text-aksen-tua">{t.menerima_titipan ? "Menerima titipan" : "Tidak menerima titipan baru"}</span>{t.lokasi_terverifikasi && <span className="rounded-md bg-sukses-latar px-2 py-1 text-xs text-sukses">Lokasi terverifikasi</span>}</div>
      {t.deskripsi && <p className="break-words text-sm">{t.deskripsi}</p>}<p className="font-semibold">{teksReputasi(reputasi, "toko")}</p></div>
    </section>
    <section className="rounded-2xl bg-white p-5 shadow-halus"><h2 className="mb-2 font-bold">Aturan titipan</h2><dl className="divide-y divide-garis text-sm">{aturan.map(([label,nilai]) => <div key={label} className="grid grid-cols-2 gap-3 py-2"><dt className="text-redup">{label}</dt><dd className="break-words text-right">{nilai || "Belum diisi"}</dd></div>)}</dl></section>
    {bolehAjukan && t.menerima_titipan && <Link href={`/umkm/kemitraan/ajukan?toko=${id}`} className={kelasTombol("utama", true)}>Ajukan kerja sama</Link>}
    {lapor && <TombolLapor terlaporId={id} nama={t.nama} terbuka={lapor.terbuka} />}
  </>;
}
