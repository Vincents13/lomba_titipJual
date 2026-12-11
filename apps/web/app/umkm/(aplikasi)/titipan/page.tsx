import type { Metadata } from "next";
import Link from "next/link";
import { KartuTitipan } from "@/components/titipan/kartu-titipan";
import { kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { KeadaanKosong } from "@/components/ui/keadaan-kosong";
import { Pesan } from "@/components/ui/pesan";
import { ambilTitipanUmkm } from "@/server/titipan/queries";

export const metadata: Metadata = { title: "Titipan · TitipJual" };

// Barang yang sedang ada di rak setiap toko langganan.
// HP: satu kolom. Laptop: kartu dalam dua kolom.
export default async function HalamanTitipan({
  searchParams,
}: {
  searchParams: Promise<{ tersimpan?: string | string[]; nota?: string | string[] }>;
}) {
  const [{ hariIni, toko }, { tersimpan, nota }] = await Promise.all([ambilTitipanUmkm(), searchParams]);
  // ?nota=<nomor> setelah hitung sisa terkirim. Nama toko dicari dari nota yang menunggu konfirmasi.
  const nomorNota = typeof nota === "string" && /^NT-\d+$/.test(nota) ? nota : null;
  const tokoNota = nomorNota ? toko.find((t) => t.nota.some((n) => n.nomor === nomorNota)) : undefined;

  return (
    <main className="mx-auto grid max-w-5xl grid-cols-1 gap-4 px-4 pt-4 pb-6 lg:px-8 lg:pt-6 lg:pb-10">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl leading-8 font-bold tracking-[-0.3px]">Titipan</h1>
          <p className="mt-1 text-sm text-redup">Barang yang sedang ada di rak toko</p>
        </div>
        {toko.length > 0 && (
          <Link href="/umkm/titipan/antar" className={kelasTombol("utama", false, "w-full sm:w-auto")}>
            <Ikon nama="plus" />
            Antar barang
          </Link>
        )}
      </header>

      {tersimpan && <Pesan jenis="sukses">Surat titip tersimpan.</Pesan>}
      {nomorNota && (
        <Pesan jenis="sukses">
          Nota {nomorNota} terkirim ke {tokoNota?.nama ?? "toko"} untuk dikonfirmasi.
        </Pesan>
      )}

      {toko.length === 0 ? (
        <KeadaanKosong
          ikon="toko"
          judul="Belum ada toko langganan"
          deskripsi="Cari toko lalu ajukan titip untuk mulai mengantar barang."
          aksi={
            <Link href="/umkm/cari" className={kelasTombol("utama")}>
              <Ikon nama="cari" />
              Cari toko
            </Link>
          }
        />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2 lg:gap-4">
          {toko.map((t) => (
            <KartuTitipan key={t.kemitraanId} toko={t} hariIni={hariIni} />
          ))}
        </div>
      )}
    </main>
  );
}
