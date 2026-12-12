import Link from "next/link";
import type { ReactNode } from "react";
import { Ikon, type NamaIkon } from "@/components/ui/ikon";
import { gabung, kelasTombol } from "@/components/ui/gaya";
import { rupiah } from "@/lib/format/angka";
import { tanggalPendek } from "@/lib/format/tanggal";
import type { ambilBeranda } from "@/server/beranda/queries";

type Data = Awaited<ReturnType<typeof ambilBeranda>>;
type Nota = Data["nota"][number];
type Peran = "umkm" | "toko";

const ZONA = "Asia/Jakarta";

function tanggalLokal(d: Date) {
  const bagian = new Intl.DateTimeFormat("en-CA", { timeZone: ZONA, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(d);
  return ["year", "month", "day"].map((k) => bagian.find((p) => p.type === k)?.value).join("-");
}

// Aksi cepat: pekerjaan harian paling sering, urut dari yang paling sering dipakai.
// Menu lain (kemitraan, produk, akun) tetap ada di navigasi dan halaman Akun.
const AKSI: Record<Peran, { judul: string; isi: string; href: string; ikon: NamaIkon }[]> = {
  umkm: [
    { judul: "Antar barang", isi: "Catat barang yang dibawa ke toko", href: "/umkm/titipan/antar", ikon: "kirim" },
    { judul: "Hitung sisa", isi: "Hitung yang laku, terbitkan nota", href: "/umkm/titipan", ikon: "nota" },
    { judul: "Cari toko", isi: "Temukan toko untuk dititipi", href: "/umkm/cari", ikon: "cari" },
    { judul: "Toko mandiri", isi: "Warung langganan tanpa aplikasi", href: "/umkm/toko-mandiri", ikon: "toko" },
  ],
  toko: [
    { judul: "Titipan di rak", isi: "Barang UMKM yang ada di tokomu", href: "/toko/titipan", ikon: "paket" },
    { judul: "Setoran", isi: "Nota dan pembayaran ke UMKM", href: "/toko/setoran", ikon: "nota" },
    { judul: "Cari produk", isi: "Temukan UMKM untuk dititipi", href: "/toko/cari", ikon: "cari" },
    { judul: "Pengajuan", isi: "Tanggapi pengajuan dari UMKM", href: "/toko/pengajuan", ikon: "dokumen" },
  ],
};

// Kalimat untuk tiap status nota, ditulis sebagai hal yang perlu dilakukan pengguna.
const TINDAKAN: Record<Peran, Partial<Record<Nota["status"], string>>> = {
  umkm: {
    menunggu_konfirmasi: "Menunggu toko memeriksa hitungan",
    disanggah: "Toko menyanggah hitungan. Periksa dan revisi",
    dibayar_menurut_toko: "Toko sudah bayar. Cek apakah uang sudah masuk",
    bermasalah: "Pembayaran bermasalah. Tunggu toko membayar ulang",
    belum_dibayar: "Belum dibayar toko",
  },
  toko: {
    menunggu_konfirmasi: "Periksa hitungan, lalu konfirmasi",
    belum_dibayar: "Belum dibayar",
    bermasalah: "UMKM belum menerima uang. Periksa pembayaran",
  },
};

type Tugas = { kunci: string; judul: string; isi: string; akhir?: string; href: string; mendesak: boolean };

export function RingkasanBeranda({ data, peran }: { data: Data; peran: Peran }) {
  const umkm = peran === "umkm";
  const sekarang = new Date();
  const hariIni = tanggalLokal(sekarang);
  const besok = tanggalLokal(new Date(sekarang.getTime() + 86400000));
  const jam = Number(new Intl.DateTimeFormat("en-GB", { timeZone: ZONA, hour: "2-digit", hourCycle: "h23" }).format(sekarang));
  const salam = jam < 11 ? "pagi" : jam < 15 ? "siang" : jam < 18 ? "sore" : "malam";
  const tanggal = new Intl.DateTimeFormat("id-ID", { timeZone: ZONA, dateStyle: "full" }).format(sekarang);
  const stok = [...data.stok].sort((a, b) => a.kedaluwarsa.localeCompare(b.kedaluwarsa));

  function terlambat(n: Nota) {
    return n.status === "belum_dibayar" && n.jatuh_tempo !== null && n.jatuh_tempo < hariIni;
  }
  function keteranganNota(n: Nota) {
    if (n.status === "belum_dibayar" && n.jatuh_tempo !== null) {
      if (n.jatuh_tempo < hariIni) return umkm ? "Terlambat dibayar. Hubungi toko" : "Terlambat. Segera bayar";
      if (n.jatuh_tempo === hariIni) return umkm ? "Jatuh tempo hari ini" : "Bayar hari ini";
      return `${TINDAKAN[peran].belum_dibayar} · jatuh tempo ${tanggalPendek(n.jatuh_tempo)}`;
    }
    return TINDAKAN[peran][n.status] ?? "";
  }

  // Satu daftar "Perlu dikerjakan": gabungan titipan hampir kedaluwarsa, nota yang menunggu
  // tindakan, dan (untuk toko) pengajuan kemitraan. Yang mendesak tampil paling atas.
  const tugas: Tugas[] = [];
  if (umkm) {
    // Satu tugas per toko: semua barang di toko itu dihitung sekaligus dalam satu kunjungan.
    const perToko = new Map<string, typeof stok>();
    for (const i of stok.filter((s) => s.kedaluwarsa <= besok)) {
      perToko.set(i.kemitraanId, [...(perToko.get(i.kemitraanId) ?? []), i]);
    }
    for (const [kemitraanId, isi] of perToko) {
      const pertama = isi[0]; // stok sudah urut dari kedaluwarsa terdekat
      const kapan =
        pertama.kedaluwarsa < hariIni ? "sudah kedaluwarsa" : pertama.kedaluwarsa === hariIni ? "kedaluwarsa hari ini" : "kedaluwarsa besok";
      const namaProduk = [...new Set(isi.map((i) => i.nama))];
      const satuan = new Set(isi.map((i) => i.satuan)).size === 1 ? pertama.satuan : "unit";
      tugas.push({
        kunci: `s-${kemitraanId}`,
        judul: `Hitung sisa di ${pertama.mitra}`,
        isi: `${namaProduk.length > 2 ? `${namaProduk.slice(0, 2).join(", ")}, +${namaProduk.length - 2}` : namaProduk.join(" dan ")} ${kapan}`,
        akhir: `${isi.reduce((j, i) => j + i.sisa, 0)} ${satuan}`,
        href: `/umkm/titipan/${kemitraanId}/hitung`,
        mendesak: true,
      });
    }
    for (const a of data.ajakan) {
      tugas.push({
        kunci: `a-${a.id}`,
        judul: `Ajakan titip dari ${a.namaToko}`,
        isi: a.namaProduk ? `Tertarik dengan ${a.namaProduk}. Ajukan titip atau tolak` : "Ajukan titip atau tolak",
        href: `/umkm/kemitraan/ajukan?ajakan=${a.id}`,
        mendesak: false,
      });
    }
  }
  // Pengajuan baru atau usulan kontrak yang menunggu jawaban pengguna ini.
  for (const k of data.perluTanggapan) {
    const baru = k.status === "diajukan" && k.versi === 1 && !umkm;
    tugas.push({
      kunci: `k-${k.kemitraanId}`,
      judul: baru ? `Pengajuan titip dari ${k.nama}` : `Usulan kontrak dari ${k.nama}`,
      isi: baru ? "Setujui, tolak, atau usulkan perubahan" : `Versi ${k.versi} menunggu jawabanmu`,
      href: umkm ? `/umkm/kemitraan/${k.kemitraanId}` : `/toko/pengajuan/${k.kemitraanId}`,
      mendesak: true,
    });
  }
  const statusPerlu: Nota["status"][] = umkm
    ? ["disanggah", "dibayar_menurut_toko", "bermasalah", "menunggu_konfirmasi"]
    : ["menunggu_konfirmasi", "belum_dibayar", "bermasalah"];
  for (const n of data.nota) {
    const jatuhTempoUmkm = umkm && n.status === "belum_dibayar" && n.jatuh_tempo !== null && n.jatuh_tempo <= hariIni;
    if (!statusPerlu.includes(n.status) && !jatuhTempoUmkm) continue;
    const mendesak =
      terlambat(n) ||
      n.status === "bermasalah" ||
      (umkm ? n.status === "disanggah" || n.status === "dibayar_menurut_toko" : n.status === "menunggu_konfirmasi");
    tugas.push({
      kunci: `n-${n.id}`,
      judul: `${n.mitra} · ${n.nomor}`,
      isi: keteranganNota(n),
      akhir: rupiah(n.total_tagihan),
      href: `/${peran}/nota/${n.id}`,
      mendesak,
    });
  }
  tugas.sort((a, b) => Number(b.mendesak) - Number(a.mendesak));

  // Pengguna UMKM yang belum punya mitra dan titipan melihat langkah awal, bukan panel kosong.
  const pemula = umkm && data.aktif === 0 && stok.length === 0;
  // Pemula yang menerima ajakan dari toko tetap melihat daftar Perlu dikerjakan.
  const kolomKiri = !pemula || tugas.length > 0;

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 lg:px-8">
      <header>
        <p className="text-sm text-redup">{tanggal}</p>
        <h1 className="mt-1 text-2xl font-bold tracking-[-0.3px] lg:text-3xl">
          Selamat {salam}, {data.nama}
        </h1>
        {!umkm && (
          <Link
            href="/toko/profil"
            className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-3 text-sm shadow-halus hover:bg-aksen-lembut focus-visible:outline-2 focus-visible:outline-aksen"
          >
            <span className={gabung("size-2.5 rounded-full", data.menerima ? "bg-sukses" : "bg-redup")} aria-hidden />
            {data.menerima ? "Tokomu sedang menerima titipan" : "Tokomu sedang tidak menerima titipan"}
            <span className="font-semibold text-aksen-tua">Ubah</span>
          </Link>
        )}
      </header>

      {pemula && <LangkahAwal adaProduk={data.produkAktif > 0} menungguToko={data.pengajuan.length} />}

      <nav aria-label="Aksi cepat" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {AKSI[peran].map((a, i) => (
          <Link
            key={a.href}
            href={a.href}
            className={gabung(
              "group relative flex min-h-28 flex-col justify-between gap-3 rounded-2xl p-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen",
              i === 0 && !pemula ? "bg-aksen text-white hover:bg-aksen-tua" : "bg-white shadow-halus hover:bg-aksen-lembut",
            )}
          >
            <span className={gabung("grid size-10 place-items-center rounded-xl", i === 0 && !pemula ? "bg-white/15" : "bg-aksen-lembut text-aksen-tua")}>
              <Ikon nama={a.ikon} />
            </span>
            {a.href === "/toko/pengajuan" && data.perluTanggapan.length > 0 && (
              <span className="absolute top-3 right-3 rounded-full bg-bahaya px-2 py-0.5 text-xs font-bold text-white tabular-nums">
                {data.perluTanggapan.length}
                <span className="sr-only"> menunggu tanggapan</span>
              </span>
            )}
            <span>
              <span className="block text-[15px] font-bold">{a.judul}</span>
              <span className={gabung("mt-0.5 block text-xs leading-4", i === 0 && !pemula ? "text-white/85" : "text-redup")}>{a.isi}</span>
            </span>
          </Link>
        ))}
      </nav>

      <div className={gabung("grid items-start gap-6", kolomKiri && "lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]")}>
        {kolomKiri && (
          <div className="min-w-0 space-y-6">
            <Bagian judul="Perlu dikerjakan" jumlah={tugas.length}>
              {tugas.length === 0 ? (
                <div className="flex items-center gap-3 p-4 text-sm text-redup">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sukses-latar text-sukses">
                    <Ikon nama="centang" ukuran={18} />
                  </span>
                  Tidak ada yang mendesak. Nota dan titipanmu aman.
                </div>
              ) : (
                <ul>
                  {tugas.slice(0, 8).map((t) => (
                    <li key={t.kunci} className="border-b border-garis last:border-b-0">
                      <Baris judul={t.judul} isi={t.isi} akhir={t.akhir} href={t.href} mendesak={t.mendesak} />
                    </li>
                  ))}
                </ul>
              )}
              {tugas.length > 8 && (
                <Link
                  href={`/${peran}/${umkm ? "nota" : "setoran"}`}
                  className="block border-t border-garis p-4 text-sm font-semibold text-aksen-tua hover:bg-krem"
                >
                  Lihat semua ({tugas.length})
                </Link>
              )}
            </Bagian>

            {!pemula && (
              <Bagian judul={umkm ? "Barang di rak toko" : "Titipan di rak"} jumlah={stok.length} href={`/${peran}/titipan`}>
                {stok.length === 0 ? (
                  <div className="grid justify-items-start gap-3 p-4 text-sm text-redup">
                    {umkm ? "Belum ada barang di rak toko. Catat pengantaran saat kamu membawa barang ke toko." : "Belum ada barang titipan di rak."}
                    {umkm && (
                      <Link href="/umkm/titipan/antar" className={kelasTombol("garis")}>
                        <Ikon nama="kirim" /> Antar barang
                      </Link>
                    )}
                  </div>
                ) : (
                  <ul>
                    {stok.slice(0, 6).map((i) => (
                      <li key={i.id} className="border-b border-garis last:border-b-0">
                        <Baris
                          judul={i.nama}
                          isi={`${i.mitra} · kedaluwarsa ${tanggalPendek(i.kedaluwarsa)}`}
                          akhir={`${i.sisa} ${i.satuan}`}
                          href={`/${peran}/titipan`}
                          mendesak={i.kedaluwarsa <= besok}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </Bagian>
            )}
          </div>
        )}

        <aside aria-label="Ringkasan" className={gabung("grid min-w-0 gap-3 sm:grid-cols-2", kolomKiri ? "lg:grid-cols-1" : "lg:grid-cols-3")}>
          <Link
            href={umkm ? "/umkm/nota" : "/toko/setoran"}
            className={gabung(
              "rounded-2xl bg-white p-5 shadow-halus transition-colors hover:bg-aksen-lembut focus-visible:outline-2 focus-visible:outline-aksen sm:col-span-2",
              "lg:col-span-1",
            )}
          >
            <span className="block text-sm text-redup">{umkm ? "Uang yang belum diterima" : "Setoran yang belum dibayar"}</span>
            <span className="mt-1 block text-3xl font-extrabold tracking-[-0.5px] tabular-nums">{rupiah(data.total)}</span>
            <span className="mt-1 block text-xs text-redup">
              {data.total === 0
                ? "Tidak ada nota yang menunggu pembayaran."
                : `Dari ${data.jumlahMitraTagihan} ${umkm ? "toko" : "UMKM"}, nota yang sudah dikonfirmasi.`}
            </span>
            <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-aksen-tua">
              {umkm ? "Buka daftar nota" : "Buka setoran"}
              <Ikon nama="chevronKanan" ukuran={16} />
            </span>
          </Link>
          <Angka label={umkm ? "Toko mitra aktif" : "UMKM mitra aktif"} nilai={data.aktif} href={umkm ? "/umkm/kemitraan" : "/toko/pengajuan"} />
          {umkm ? (
            <Angka label="Produk aktif" nilai={data.produkAktif} href="/umkm/akun/produk" />
          ) : (
            <Angka label="Pengajuan menunggu" nilai={data.pengajuan.length} href="/toko/pengajuan" />
          )}
        </aside>
      </div>
    </main>
  );
}

function Bagian({ judul, jumlah, href, children }: { judul: string; jumlah: number; href?: string; children: ReactNode }) {
  return (
    <section className="min-w-0 overflow-hidden rounded-2xl bg-white shadow-halus">
      <div className="flex items-center justify-between gap-3 border-b border-garis px-4 py-3">
        <h2 className="flex items-center gap-2 text-base font-bold">
          {judul}
          {jumlah > 0 && <span className="rounded-full bg-aksen-lembut px-2 py-0.5 text-xs font-bold text-aksen-lembut-teks tabular-nums">{jumlah}</span>}
        </h2>
        {href && (
          <Link href={href} className="flex min-h-11 items-center text-sm font-semibold text-aksen-tua hover:underline">
            Lihat semua
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

function Baris({ judul, isi, akhir, href, mendesak }: { judul: string; isi: string; akhir?: string; href: string; mendesak: boolean }) {
  return (
    <Link href={href} className="flex items-center gap-3 px-4 py-3.5 hover:bg-krem focus-visible:bg-krem focus-visible:outline-none">
      <span className={gabung("h-9 w-1 shrink-0 rounded-full", mendesak ? "bg-bahaya" : "bg-transparent")} aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{judul}</span>
        <span className={gabung("mt-0.5 block text-[13px] leading-[18px]", mendesak ? "text-bahaya" : "text-redup")}>{isi}</span>
      </span>
      {akhir && <span className="shrink-0 text-sm font-bold tabular-nums">{akhir}</span>}
      <Ikon nama="chevronKanan" ukuran={18} className="shrink-0 text-redup" />
    </Link>
  );
}

function Angka({ label, nilai, href }: { label: string; nilai: number; href: string }) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between gap-3 rounded-2xl bg-white px-5 py-4 shadow-halus transition-colors hover:bg-aksen-lembut focus-visible:outline-2 focus-visible:outline-aksen"
    >
      <span className="text-sm text-redup">{label}</span>
      <span className="flex items-center gap-2">
        <span className="text-xl font-bold tabular-nums">{nilai}</span>
        <Ikon nama="chevronKanan" ukuran={16} className="text-redup" />
      </span>
    </Link>
  );
}

// Urutan nyata yang harus dilalui UMKM baru sebelum bisa menitip barang.
function LangkahAwal({ adaProduk, menungguToko }: { adaProduk: boolean; menungguToko: number }) {
  const langkah = [
    {
      judul: "Tambah produk",
      isi: "Isi harga jual, harga setor, dan masa simpan.",
      href: "/umkm/akun/produk/tambah",
      label: "Tambah produk",
      selesai: adaProduk,
    },
    menungguToko > 0
      ? {
          judul: "Tunggu jawaban toko",
          isi: `${menungguToko} pengajuan titip sedang menunggu jawaban toko. Kamu akan dapat notifikasi.`,
          href: "/umkm/kemitraan",
          label: "Lihat pengajuan",
          selesai: false,
        }
      : {
          judul: "Cari toko untuk dititipi",
          isi: "Ajukan titip ke toko di dekatmu. Punya warung langganan tanpa aplikasi? Catat sebagai toko mandiri.",
          href: "/umkm/cari",
          label: "Cari toko",
          selesai: false,
        },
    {
      judul: "Antar barang pertama",
      isi: "Setelah toko setuju, catat barang yang kamu bawa ke rak.",
      href: "/umkm/titipan/antar",
      label: "Antar barang",
      selesai: false,
    },
  ];
  const aktif = langkah.findIndex((l) => !l.selesai);

  return (
    <section aria-labelledby="judul-langkah-awal" className="rounded-2xl bg-white p-5 shadow-halus">
      <h2 id="judul-langkah-awal" className="text-lg font-bold">
        Mulai menitip dalam 3 langkah
      </h2>
      <p className="mt-1 text-sm text-redup">Kerjakan dari atas. Langkah yang perlu kamu lakukan sekarang diberi warna.</p>
      <ol className="mt-4 grid gap-3 lg:grid-cols-3">
        {langkah.map((l, i) => {
          const sekarang = i === aktif;
          return (
            <li key={l.judul} className={gabung("flex gap-3 rounded-xl border p-4 lg:flex-col", sekarang ? "border-aksen bg-aksen-lembut/50" : "border-garis")}>
              <span
                className={gabung(
                  "grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold",
                  l.selesai ? "bg-sukses text-white" : sekarang ? "bg-aksen text-white" : "bg-krem text-redup",
                )}
              >
                {l.selesai ? <Ikon nama="centang" ukuran={16} /> : i + 1}
              </span>
              <span className="grid min-w-0 flex-1 content-start gap-1">
                <span className={gabung("text-[15px] font-bold", l.selesai && "text-redup line-through")}>{l.judul}</span>
                <span className="text-[13px] leading-[18px] text-redup">{l.isi}</span>
                {sekarang && (
                  <span className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                    <Link href={l.href} className={kelasTombol("utama")}>
                      {l.label}
                    </Link>
                    {l.href === "/umkm/cari" && (
                      <Link href="/umkm/toko-mandiri/baru" className={kelasTombol("teks")}>
                        Catat toko mandiri
                      </Link>
                    )}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
