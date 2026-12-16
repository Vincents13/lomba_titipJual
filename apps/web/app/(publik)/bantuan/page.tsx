import Link from "next/link";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { KerangkaPublik, LabelMerintis } from "@/components/alur/jelajah";
import { CariTopik } from "@/components/bantuan/cari-topik";
import { Ikon } from "@/components/ui/ikon";
import { LAYANAN_CS } from "@/lib/bantuan/layanan";
import { kelasTombol } from "@/components/ui/gaya";
import { LencanaTerverifikasi } from "@/components/ui/lencana-terverifikasi";
import { rupiah } from "@/lib/format/angka";
import { ambilPengguna } from "@/server/auth/sesi";
import { aturanUntukBantuan } from "@/server/bantuan/queries";

export const metadata: Metadata = { title: "Pusat bantuan · TitipJual" };

function Topik({ id, judul, children, buka = false }: { id: string; judul: string; children: ReactNode; buka?: boolean }) {
  return (
    <details id={id} data-topik open={buka} className="group scroll-mt-24 border-b border-garis last:border-0">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 py-3 text-base font-semibold [&::-webkit-details-marker]:hidden">
        {judul}
        <Ikon nama="chevronBawah" className="shrink-0 text-redup transition-transform group-open:rotate-180" />
      </summary>
      <div className="grid max-w-[68ch] gap-3 pb-5 text-[15px] leading-relaxed">{children}</div>
    </details>
  );
}

function Kelompok({ judul, children }: { judul: string; children: ReactNode }) {
  return (
    <section data-kelompok aria-label={judul} className="rounded-2xl bg-white px-4 pt-4 lg:px-6">
      <h2 className="text-sm font-bold text-redup">{judul}</h2>
      {children}
    </section>
  );
}

const POPULER: Array<[string, string]> = [
  ["label-merintis", "Label Sedang Merintis"],
  ["komisi", "Komisi minimal toko"],
  ["uang-belum-masuk", "Uang belum masuk"],
  ["terverifikasi", "Lencana Terverifikasi"],
  ["lupa-sandi", "Lupa kata sandi"],
];

function Contoh({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border-l-4 border-matahari bg-krem px-4 py-3 text-sm leading-relaxed"><p className="mb-1 font-bold">Contoh</p>{children}</div>;
}

// Pusat bantuan (umpan balik pemilik 15 Des 2026): menjelaskan aturan yang tampil di aplikasi,
// dengan angka dari pengaturan admin, lalu menyediakan chat dengan CS.
export default async function PusatBantuan({ searchParams }: { searchParams: Promise<{ topik?: string }> }) {
  const [pengguna, a, { topik }] = await Promise.all([ambilPengguna(), aturanUntukBantuan(), searchParams]);
  const syarat = [
    <>Usahamu masih baru. Karena lama usaha tidak lagi ditanyakan saat daftar, syarat ini terpenuhi untuk semua UMKM baru.</>,
    <>Pendapatan dari titipan dalam 30 hari terakhir paling banyak <strong>{rupiah(a.omzetMaks)}</strong>.</>,
    <>Toko aktif kurang dari <strong>{a.tokoAktifKurangDari} toko</strong>. Toko dihitung aktif bila ada pengantaran atau kunjungan dalam {a.tokoAktifHari} hari terakhir.</>,
  ];

  return (
    <KerangkaPublik pengguna={pengguna}>
      <header className="grid gap-2">
        <h1 className="text-[28px] leading-9 font-bold">Pusat bantuan</h1>
        <p className="max-w-[60ch] text-redup">Penjelasan aturan di TitipJual dengan contoh. Kalau masih bingung, tanyakan langsung ke CS.</p>
        <div className="mt-2 max-w-xl"><CariTopik /></div>
        <nav aria-label="Topik populer" className="flex flex-wrap gap-2">
          {POPULER.map(([id, nama]) => (
            <Link key={id} href={`/bantuan?topik=${id}#${id}`} className="inline-flex min-h-10 items-center rounded-full border border-garis-isian/60 bg-white px-3.5 text-sm hover:border-hijau">{nama}</Link>
          ))}
        </nav>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="grid gap-4">
        <Kelompok judul="Akun dan profil">
          <Topik id="label-merintis" judul="Apa itu label Sedang Merintis?" buka={topik === "label-merintis"}>
            <p><LabelMerintis /> menandai UMKM yang baru mulai, supaya toko yang ingin mendukung usaha kecil mudah menemukannya. Label tampil di profil dan produkmu.</p>
            <p>Kamu mendapat label bila <strong>minimal {a.syaratMinimal} dari 3 syarat</strong> ini terpenuhi:</p>
            <ol className="grid list-decimal gap-1.5 pl-5">{syarat.map((s, i) => <li key={i}>{s}</li>)}</ol>
            <p>Label berlaku paling lama {a.masaLabel} hari sejak pertama didapat. Label hilang lebih cepat bila syarat yang terpenuhi tinggal kurang dari {a.syaratMinimal}. Label hanya bisa didapat sekali per akun.</p>
            <Contoh>Bu Sri baru membuka usaha keripik. Pendapatan titipannya sebulan terakhir Rp4.000.000 dan ia titip di 2 toko. Ketiga syarat terpenuhi, jadi ia mendapat label. Dua bulan kemudian ia titip di 6 toko aktif dan pendapatannya Rp30.000.000 sebulan. Hanya 1 syarat yang tersisa, jadi labelnya hilang dan tidak bisa didapat lagi.</Contoh>
          </Topik>

          <Topik id="terverifikasi" judul="Bagaimana cara mendapat lencana Terverifikasi?" buka={topik === "terverifikasi"}>
            <p><LencanaTerverifikasi kecil /> berarti admin sudah memeriksa nomor WhatsApp, alamat, dan KTP pemilik akun. Lencana ini menaikkan urutanmu di pencarian, tetapi akun tanpa lencana tetap bisa bertransaksi.</p>
            <p>Buka <strong>Akun → Verifikasi akun</strong>, isi NIK dan nama sesuai KTP, lalu unggah foto KTP. Foto KTP dihapus begitu admin memutuskan, dan NIK disamarkan sehingga hanya 4 angka terakhir yang tersimpan.</p>
          </Topik>

          <Topik id="lupa-sandi" judul="Lupa kata sandi atau tidak bisa masuk" buka={topik === "lupa-sandi"}>
            <p>Di halaman <Link href="/masuk" className="font-semibold text-hijau-tua underline">Masuk</Link>, tekan <strong>Lupa kata sandi?</strong>, lalu isi email akunmu. Tautan untuk membuat kata sandi baru dikirim ke email itu. Setelah kata sandi diganti, perangkat lain yang masih masuk akan dikeluarkan.</p>
            <p><strong>CS TitipJual tidak pernah meminta kata sandi atau tautan dari email.</strong> Jangan berikan keduanya kepada siapa pun, termasuk yang mengaku dari TitipJual.</p>
          </Topik>

          <Topik id="data-pribadi" judul="Data apa yang bisa dilihat pengguna lain?" buka={topik === "data-pribadi"}>
            <ul className="grid list-disc gap-1 pl-5">
              <li><strong>UMKM:</strong> toko hanya melihat nama usaha, kelurahan, kota, produk, dan penilaian. Alamat lengkap dan titik lokasi rumahmu hanya untukmu dan admin verifikasi.</li>
              <li><strong>Toko:</strong> alamat dan pin toko tampil publik supaya UMKM bisa datang.</li>
              <li><strong>Nomor WhatsApp</strong> hanya tampil ke pengguna yang sudah masuk.</li>
              <li><strong>KTP:</strong> foto dihapus setelah admin memutuskan, dan NIK disamarkan menjadi 4 angka terakhir.</li>
            </ul>
            <p>Rincian lengkapnya ada di <Link href="/privasi" className="font-semibold text-hijau-tua underline">Kebijakan Privasi</Link>.</p>
          </Topik>

          <Topik id="lapor" judul="Bagaimana melaporkan pengguna?" buka={topik === "lapor"}>
            <p>Buka profil toko atau UMKM yang bermasalah, lalu tekan <strong>Laporkan</strong>. Pilih alasannya, misalnya alamat salah, data palsu, atau tidak menepati kesepakatan. Admin memeriksa laporan dan kamu mendapat notifikasi hasilnya. Pengguna yang dilaporkan tidak tahu siapa yang melapor.</p>
          </Topik>
        </Kelompok>

        <Kelompok judul="Titip dan kunjungan">
          <Topik id="titip" judul="Bagaimana cara titip ke toko?" buka={topik === "titip"}>
            <p>Cari toko di <Link href="/jelajah" className="font-semibold text-hijau-tua underline">Jelajah</Link> atau menu Cari toko, buka tokonya, lalu tekan <strong>Titip ke toko ini</strong>. Isi jumlah barang tiap produk. Harga jual dan harga setor diambil dari Produk saya dan sama untuk semua toko.</p>
            <p>Pada titipan pertama ke sebuah toko, kamu juga menentukan <strong>lama titip</strong> dan <strong>jadwal bayar</strong>. Toko lalu menerima atau menolak. Setelah diterima, pengantaran berikutnya langsung tercatat tanpa menunggu toko.</p>
            <Contoh>Bu Sri menitip 20 bungkus keripik ke Kedai Dimas, lama titip 7 hari, bayar tiap Jumat. Kedai Dimas menerima. Minggu depannya Bu Sri mengisi ulang 15 bungkus, dan pengantaran itu langsung tercatat.</Contoh>
          </Topik>

          <Topik id="komisi" judul="Apa itu komisi minimal toko?" buka={topik === "komisi"}>
            <p>Harga jual dan harga setor kamu tetapkan sekali di <strong>Produk saya</strong>, dan berlaku sama di semua toko. Selisihnya adalah bagian toko. Toko memasang komisi minimal, yaitu bagian paling kecil yang mau mereka terima.</p>
            <p>Bila bagian yang diberikan produkmu lebih kecil dari komisi minimal toko, produk itu belum bisa dititip ke toko tersebut. Di Cari toko tandanya terlihat: <strong>cocok</strong> atau <strong>belum cocok</strong>.</p>
            <Contoh>Keripik dijual Rp12.000 dan disetor Rp9.600, jadi toko mendapat Rp2.400 (20%). Kedai yang minta komisi 15% atau 20% cocok. Toko oleh-oleh yang minta 25% belum cocok, kecuali kamu menurunkan harga setor di Produk saya menjadi Rp9.000.</Contoh>
          </Topik>

          <Topik id="jadwal-bayar" judul="Siapa yang menentukan lama titip dan jadwal bayar?" buka={topik === "jadwal-bayar"}>
            <p>UMKM yang menentukan, saat titipan pertama ke tiap toko. Toko menentukan komisi minimal, kategori yang dicari, dan hari bukanya.</p>
            <ul className="grid list-disc gap-1 pl-5">
              <li><strong>Bayar tiap kunjungan</strong>: tagihan jatuh tempo pada hari kunjungan itu.</li>
              <li><strong>Bayar mingguan</strong>: semua kunjungan dalam seminggu digabung menjadi satu tagihan yang jatuh tempo pada hari yang kamu pilih.</li>
            </ul>
            <p>Untuk mengganti jadwal, akhiri kemitraan setelah rak kosong dan tagihan lunas, lalu titip lagi.</p>
          </Topik>

          <Topik id="kunjungan" judul="Apa yang dicatat saat kunjungan?" buka={topik === "kunjungan"}>
            <p>Saat datang ke toko, pilih produk yang kamu hitung hari ini. Untuk tiap produk, isi yang <strong>masih di rak</strong> (sisa yang masih bagus boleh ditinggal) dan yang <strong>dibawa pulang</strong>. Aplikasi menghitung <strong>laku = di rak − masih di rak − dibawa pulang</strong>, lalu tagihannya. Produk yang tidak dihitung tidak berubah dan tidak masuk tagihan kunjungan ini.</p>
            <Contoh>Donat tahan 2 hari, Keripik tahan 30 hari. Rabu Bu Sri hanya menghitung Donat: 20 di rak, 3 dibawa pulang, laku 17. Senin berikutnya ia menghitung Keripik: 30 di rak, 12 masih bagus ditinggal, laku 18 × Rp9.600 = Rp172.800.</Contoh>
            <p>Bila masa titip sebuah produk sudah habis, produk itu wajib dihitung dan sisanya wajib dibawa pulang. Produk yang masih menunggu konfirmasi toko di kunjungan lain belum bisa dihitung lagi, tetapi produk lain tetap bisa.</p>
            <p>Toko terdaftar mengonfirmasi jumlahnya atau menyanggah bila berbeda. Lokasi kunjungan dianggap sesuai bila GPS-mu dalam {a.radiusGps} meter dari pin toko.</p>
          </Topik>

          <Topik id="hitungan-beda" judul="Jumlah kunjungan tidak sesuai" buka={topik === "hitungan-beda"}>
            <p>Toko terdaftar memeriksa setiap kunjungan. Bila jumlah barang yang kembali berbeda, toko menekan <strong>Ada yang tidak sesuai</strong> dan menulis jumlah menurut toko. UMKM lalu memperbaiki hitungan dan toko mengonfirmasi ulang. Nomor nota tetap sama dan riwayat perubahannya tersimpan.</p>
            <Contoh>Bu Sri mencatat 10 keripik kembali. Kedai Dimas menghitung 8. Dimas menekan Ada yang tidak sesuai dan menulis 8. Bu Sri mengecek ulang, merevisi menjadi 8, lalu Dimas menekan Sesuai.</Contoh>
          </Topik>
        </Kelompok>

        <Kelompok judul="Tagihan dan pembayaran">
          <Topik id="tagihan" judul="Kapan tagihan dianggap dibayar tepat waktu?" buka={topik === "tagihan"}>
            <p>Tagihan dibayar tepat waktu bila toko menandai sudah bayar paling lambat pada tanggal jatuh tempo, sesuai jadwal bayar yang disepakati di kemitraan itu. Persen tepat waktu tampil di profil toko.</p>
            <p>Setelah toko menandai bayar, UMKM mengonfirmasi uang diterima. Bila UMKM tidak menjawab dalam {a.lunasOtomatis} hari, tagihan otomatis dianggap lunas.</p>
          </Topik>

          <Topik id="uang-belum-masuk" judul="Toko bilang sudah bayar, tetapi uang belum masuk" buka={topik === "uang-belum-masuk"}>
            <p>Buka tagihannya, lalu tekan <strong>Belum diterima</strong> dan tulis alasannya bila perlu. Toko mendapat notifikasi dan tagihan ditandai bermasalah, jadi tidak lunas otomatis. Selesaikan lewat tombol WhatsApp di tagihan itu. Setelah uang masuk, tekan <strong>Uang sudah diterima</strong>.</p>
            <p>Tekan Belum diterima sebelum {a.lunasOtomatis} hari sejak toko menandai bayar. Lewat dari itu, tagihan otomatis dianggap lunas.</p>
            <p>Bila tidak selesai lewat WhatsApp, laporkan tokonya atau chat CS dan sebutkan nomor nota (NT-…).</p>
          </Topik>

        </Kelompok>

        <Kelompok judul="Penilaian dan toko mandiri">
          <Topik id="penilaian" judul="Dari mana angka persen laku?" buka={topik === "penilaian"}>
            <p>Persen laku = barang laku dibagi barang diantar, dari kunjungan 90 hari terakhir yang sudah dikonfirmasi. Angka baru tampil bila datanya cukup, supaya satu kunjungan tidak menentukan penilaian.</p>
            <p>Untuk produk, kamu juga bisa melihat persen laku di tiap jenis toko, misalnya kafe dan warung.</p>
          </Topik>

          <Topik id="toko-mandiri" judul="Apa itu toko mandiri?" buka={topik === "toko-mandiri"}>
            <p>Toko langganan yang tidak memakai aplikasi. UMKM mencatatnya sendiri tanpa kontrak: cukup nama, kontak, lokasi, dan lama titip. Kunjungan langsung tercatat dan masuk tagihan. Toko menerima nota lewat tautan WhatsApp yang berlaku {a.tautanBerlaku} hari.</p>
          </Topik>
        </Kelompok>
        </div>

        <aside className="grid gap-3 rounded-2xl bg-hijau p-5 text-white lg:sticky lg:top-20">
          <Ikon nama="chat" ukuran={28} />
          <h2 className="text-xl font-bold">Masih ada pertanyaan?</h2>
          <p className="text-sm text-white/90">Pilih topik, lalu tulis pertanyaanmu. Balasan muncul di Pertanyaanku dan sebagai notifikasi.</p>
          <dl className="grid gap-1 rounded-xl bg-white/10 px-3 py-2 text-sm">
            <div><dt className="inline font-semibold">Jam layanan: </dt><dd className="inline">{LAYANAN_CS.jam}</dd></div>
            <div><dt className="inline font-semibold">Waktu balas: </dt><dd className="inline">{LAYANAN_CS.target.replace(/^Dibalas /, "")}</dd></div>
          </dl>
          <Link href={pengguna ? "/bantuan/chat" : `/masuk?lanjut=${encodeURIComponent("/bantuan/chat")}`}
            className={kelasTombol("garis", true, "border-white bg-white text-hijau-tua hover:bg-white/90")}>
            {pengguna ? "Chat dengan CS" : "Masuk untuk chat CS"}
          </Link>
          <p className="text-[13px] text-white/80">
            <Link href="/privasi" className="underline">Kebijakan Privasi</Link> · <Link href="/syarat" className="underline">Syarat Layanan</Link>
          </p>
        </aside>
      </div>
    </KerangkaPublik>
  );
}
