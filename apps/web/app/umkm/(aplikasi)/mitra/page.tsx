import type { Metadata } from "next";
import Link from "next/link";
import { ChipTautan, KartuMitra, RingkasanAtas, TabelMitra } from "@/components/mitra/daftar-mitra";
import { kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { KeadaanKosong } from "@/components/ui/keadaan-kosong";
import { adalahUrutMitra, ringkasKinerja, urutkanKinerja, type UrutMitra } from "@/lib/mitra/kinerja";
import { adalahPeriodeMitra, ambilKinerjaMitra, type PeriodeMitra } from "@/server/mitra/queries";

export const metadata: Metadata = { title: "Mitra saya · TitipJual" };

const LABEL_PERIODE: Record<PeriodeMitra, string> = { "30": "30 hari", "90": "90 hari", semua: "Semua" };
const LABEL_URUT: Record<UrutMitra, string> = {
  untung: "Untung terbesar",
  laku: "Paling laku",
  belum_lunas: "Belum lunas",
};

// Bawaan (90 hari, untung terbesar) tidak ditulis di URL.
function alamat(periode: PeriodeMitra, urut: UrutMitra): string {
  const q = new URLSearchParams();
  if (periode !== "90") q.set("periode", periode);
  if (urut !== "untung") q.set("urut", urut);
  const s = q.toString();
  return s ? `/umkm/mitra?${s}` : "/umkm/mitra";
}

// Kinerja tiap toko. HP: kartu per toko. Laptop: tabel lebar.
export default async function HalamanMitra({
  searchParams,
}: {
  searchParams: Promise<{ periode?: string | string[]; urut?: string | string[] }>;
}) {
  const sp = await searchParams;
  const periode: PeriodeMitra = adalahPeriodeMitra(sp.periode) ? sp.periode : "90";
  const urut: UrutMitra = adalahUrutMitra(sp.urut) ? sp.urut : "untung";
  const { adaData, toko } = await ambilKinerjaMitra(periode);
  const daftar = urutkanKinerja(toko, urut);

  return (
    <main className="mx-auto grid max-w-6xl grid-cols-1 gap-4 px-4 pt-4 pb-6 lg:px-8 lg:pt-6 lg:pb-10">
      <header>
        <h1 className="text-2xl leading-8 font-bold tracking-[-0.3px]">Mitra saya</h1>
        <p className="mt-1 text-sm text-redup">Kinerja tiap toko dari nota yang sudah dikonfirmasi.</p>
      </header>

      {!adaData ? (
        <KeadaanKosong
          ikon="toko"
          judul="Belum ada data mitra"
          deskripsi="Angka muncul setelah nota pertama dikonfirmasi toko."
          aksi={
            <Link href="/umkm/titipan" className={kelasTombol("utama")}>
              <Ikon nama="paket" />
              Buka titipan
            </Link>
          }
        />
      ) : (
        <>
          <ChipTautan
            label="Periode"
            pilihan={(Object.keys(LABEL_PERIODE) as PeriodeMitra[]).map((p) => ({
              href: alamat(p, urut),
              teks: LABEL_PERIODE[p],
              dipilih: p === periode,
            }))}
          />
          <RingkasanAtas r={ringkasKinerja(toko)} />
          <ChipTautan
            label="Urutkan"
            pilihan={(Object.keys(LABEL_URUT) as UrutMitra[]).map((u) => ({
              href: alamat(periode, u),
              teks: LABEL_URUT[u],
              dipilih: u === urut,
            }))}
          />
          <KartuMitra toko={daftar} />
          <TabelMitra toko={daftar} />
          <p className="text-[13px] leading-[18px] text-redup">
            Untung = laku × (harga setor − modal saat ini). Angka perkiraan; modal yang berubah memengaruhi hasil.
          </p>
        </>
      )}
    </main>
  );
}
