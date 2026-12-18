import Link from "next/link";
import { kelasTombol } from "@/components/ui/gaya";
import { IlustrasiRak } from "@/components/ui/ilustrasi-rak";
import { Ikon, type NamaIkon } from "@/components/ui/ikon";
import { Logo } from "@/components/ui/logo";
import { SimulasiUntung } from "@/components/landing/simulasi-untung";

const MASALAH: { ikon: NamaIkon; judul: string; isi: string }[] = [
  { ikon: "target", judul: "Sulit cari toko", isi: "Peluang titip tersebar dan sulit dibandingkan." },
  { ikon: "alatMakan", judul: "Kesepakatan cuma lisan", isi: "Harga setor, jadwal bayar, dan sisa barang mudah terlupa." },
  { ikon: "surat", judul: "Catatan berantakan", isi: "Sisa, nota, dan pembayaran tersimpan di banyak tempat." },
];
const TAHAP: typeof MASALAH = [
  { ikon: "pin", judul: "Temukan", isi: "Cari toko yang cocok dengan produk dan jarak aman." },
  { ikon: "centang", judul: "Titip", isi: "Pilih toko yang komisinya cocok, isi jumlah barang, lalu kirim titipan." },
  { ikon: "surat", judul: "Kunjungi", isi: "Hitung yang laku, sisanya boleh tetap di rak. Toko mengonfirmasi dan membayar." },
  { ikon: "lencana", judul: "Untung", isi: "Laporan laba dan penilaian dari data titipan nyata." },
];
const JUDUL_KECIL = "text-xs font-bold tracking-wider text-terra-800 uppercase";
const JUDUL = "mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl";
const BAGIAN = "border-t border-garis py-12 sm:py-16";

function Pratinjau() {
  return (
    <div className="mx-auto mt-7 grid max-w-3xl gap-4 sm:grid-cols-3">
      {[
        { judul: "Beranda UMKM", label: "Agenda hari ini", baris: ["Kedai Kopi Sore Teduh", "Kantin Sehat Darmo"], keterangan: "Agenda dan tindakan penting dalam satu tampilan." },
        { judul: "Kunjungan", label: "Diantar 30 bungkus", baris: ["Kembali 10", "Laku 20 · isi ulang 30"], keterangan: "Catat yang kembali langsung di depan rak." },
        { judul: "Nota NT-0087", label: "Total setoran", baris: ["Rp192.000", "Menunggu konfirmasi"], keterangan: "Nota rapi dan siap dikonfirmasi toko." },
      ].map((p) => (
        <figure key={p.judul} className="mx-auto w-full max-w-56">
          <div className="overflow-hidden rounded-2xl border border-garis bg-krem shadow-sedang">
            <div className="bg-white p-3"><Logo kecil /></div>
            <div className="min-h-48 p-3">
              <p className="text-xs text-redup">Contoh tampilan</p>
              <p className="mt-1 font-bold">{p.judul}</p>
              <div className="mt-3 rounded-xl bg-white p-3 text-xs">
                <p className="font-bold">{p.label}</p>
                {p.baris.map((b) => <p key={b} className="mt-2 border-t border-garis pt-2 text-redup">{b}</p>)}
              </div>
            </div>
            <div className="flex justify-around bg-white p-3 text-redup" aria-hidden="true">
              {(["tas", "target", "toko", "surat", "lencana"] as const).map((i) => <Ikon key={i} nama={i} ukuran={16} />)}
            </div>
          </div>
          <figcaption className="mt-3 text-center text-xs leading-5 text-redup">{p.keterangan}</figcaption>
        </figure>
      ))}
    </div>
  );
}

export default function Home() {
  return (
    <div className="bg-white text-tinta">
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 border-b border-garis px-5 py-3 lg:px-8">
        <Link href="/" aria-label="TitipJual, halaman awal"><Logo kecil /></Link>
        <nav className="order-last flex w-full justify-center gap-5 text-sm text-redup sm:order-none sm:w-auto" aria-label="Navigasi publik">
          <a href="#cara-kerja" className="py-2 hover:text-terra-800">Cara kerja</a>
          <a href="#simulasi" className="py-2 hover:text-terra-800">Simulasi untung</a>
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/jelajah" className={kelasTombol("teks")}>Jelajah</Link>
          <Link href="/masuk" className={kelasTombol("teks")}>Masuk</Link>
          <Link href="/daftar" className={kelasTombol()}>Daftar</Link>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 lg:px-8">
        <section className="grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-2 lg:gap-12">
          <div>
            <p className={JUDUL_KECIL}>TitipJual untuk UMKM makanan &amp; toko lokal</p>
            <h1 className="mt-3 text-4xl leading-tight font-extrabold tracking-tight lg:text-5xl">Titip jual makanan jadi rapi, toko baru jadi dekat</h1>
            <p className="mt-5 max-w-lg leading-7 text-redup">Temukan toko, titipkan produk, catat kunjungan, dan rapikan setoran dalam satu alur yang mudah dipahami.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/daftar" className={kelasTombol()}><Ikon nama="tas" /> Daftar</Link>
              <Link href="/jelajah" className={kelasTombol("garis")}>Lihat toko dan produk</Link>
              <a href="#cara-kerja" className={kelasTombol("garis")}>Lihat cara kerja <Ikon nama="panahKanan" /></a>
            </div>
          </div>
          <div className="rounded-3xl bg-krem px-4 pt-8 pb-20 shadow-sedang sm:px-8"><IlustrasiRak /></div>
        </section>
        <section className={BAGIAN}>
          <p className={JUDUL_KECIL}>Masalah sehari-hari</p>
          <h2 className={JUDUL}>Titip jual seharusnya tidak mengandalkan ingatan</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {MASALAH.map((p) => <article key={p.judul} className="rounded-2xl border border-garis bg-white p-5 shadow-halus"><Ikon nama={p.ikon} ukuran={28} className="mb-5 text-terra-700" /><h3 className="font-bold">{p.judul}</h3><p className="mt-2 text-sm leading-6 text-redup">{p.isi}</p></article>)}
          </div>
        </section>
        <section id="cara-kerja" className={BAGIAN}>
          <p className={JUDUL_KECIL}>Empat tahap</p>
          <h2 className={JUDUL}>Dari toko pertama sampai reputasi</h2>
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {TAHAP.map((p, i) => <article key={p.judul} className="rounded-2xl bg-krem p-5"><p className="text-xs font-bold text-terra-800">0{i + 1}</p><Ikon nama={p.ikon} ukuran={28} className="mt-6 mb-4 text-terra-700" /><h3 className="font-bold">{p.judul}</h3><p className="mt-2 text-sm leading-6 text-redup">{p.isi}</p></article>)}
          </div>
        </section>
        <section className={BAGIAN}>
          <p className={JUDUL_KECIL}>Lihat aplikasinya</p>
          <h2 className={JUDUL}>Layar yang mengikuti pekerjaan di lapangan</h2>
          <Pratinjau />
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {[{ peran: "UMKM", judul: "Dari dapur ke lebih banyak rak", daftar: ["Cari toko terdekat dan lihat seberapa laku", "Catat kunjungan dan isi ulang", "Pantau tagihan dan laba"], kelas: "bg-terra-50", aksen: "text-terra-800" }, { peran: "Toko", judul: "Terima produk dengan aturan yang jelas", daftar: ["Pasang profil toko dan komisi", "Konfirmasi kunjungan", "Bayar tagihan tepat waktu"], kelas: "bg-teal-50", aksen: "text-teal-800" }].map((p) => <article key={p.peran} className={`rounded-2xl p-5 sm:p-6 ${p.kelas}`}><p className={`text-xs font-bold ${p.aksen}`}>Untuk {p.peran}</p><h3 className="mt-2 text-xl font-bold">{p.judul}</h3><ul className="mt-4 grid gap-3 text-sm">{p.daftar.map((d) => <li key={d} className="flex items-center gap-2"><Ikon nama="centang" className={p.aksen} />{d}</li>)}</ul></article>)}
          </div>
        </section>
        <section id="simulasi" className={`${BAGIAN} grid items-center gap-6 lg:grid-cols-[2fr_3fr]`}>
          <div><p className={JUDUL_KECIL}>Simulasi untung</p><h2 className={JUDUL}>Lihat untung sebelum menitip</h2><p className="mt-3 text-sm leading-6 text-redup">Ubah harga jual, harga setor, dan modal untuk melihat perkiraan hasil per bungkus.</p></div>
          <SimulasiUntung />
        </section>
        <p className="mb-10 rounded-xl bg-krem p-3 text-xs text-redup">Nama toko dan angka pada ilustrasi halaman ini adalah data contoh.</p>
      </main>
      <footer className="bg-tinta text-white"><div className="mx-auto grid max-w-6xl gap-6 px-5 py-9 sm:grid-cols-2 lg:px-8"><div><div className="flex items-center gap-2 font-extrabold"><span className="rounded-lg bg-terra-600 p-2"><Ikon nama="tas" /></span>TitipJual</div><p className="mt-3 text-sm text-white/75">Kerja sama titip jual yang lebih jelas untuk dapur, warung, dan rak lokal.</p></div><nav className="flex flex-wrap items-start gap-5 text-sm sm:justify-end" aria-label="Navigasi footer"><Link href="/jelajah" className="hover:underline">Jelajah</Link><Link href="/masuk" className="hover:underline">Masuk</Link><a href="#cara-kerja" className="hover:underline">Cara kerja</a><a href="#simulasi" className="hover:underline">Simulasi untung</a><Link href="/bantuan" className="hover:underline">Pusat bantuan</Link><Link href="/privasi" className="hover:underline">Kebijakan Privasi</Link><Link href="/syarat" className="hover:underline">Syarat Layanan</Link></nav></div></footer>
    </div>
  );
}
