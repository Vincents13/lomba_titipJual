import Link from "next/link";
import type { Metadata } from "next";
import { KerangkaPublik } from "@/components/alur/jelajah";
import { BarisToko, DaftarToko, KartuProduk } from "@/components/katalog/kartu";
import { BarisUrutan, PanelFilter } from "@/components/katalog/panel-filter";
import { KeadaanKosong } from "@/components/ui/keadaan-kosong";
import { kelasTombol } from "@/components/ui/gaya";
import { bacaFilter, jumlahFilter } from "@/lib/katalog/filter";
import { ambilPengguna } from "@/server/auth/sesi";
import { cariKatalogProduk, cariKatalogToko, daftarKota, pusatPencarian } from "@/server/alur/jelajah";

export const metadata: Metadata = { title: "Jelajah produk UMKM · TitipJual" };

type Param = Record<string, string | string[] | undefined>;

// Jelajah (umpan balik pemilik 15 Des 2026): tanpa tab. Yang tampil langsung produk UMKM. Toko
// muncul bila pengguna mencari kata kunci atau memakai filter khusus toko (jarak, jenis, komisi).
export default async function Jelajah({ searchParams }: { searchParams: Promise<Param> }) {
  const sp = await searchParams;
  const f = bacaFilter(sp);
  const pengguna = await ambilPengguna();
  const filterToko = !!(f.radius || f.jenis || f.komisiMaks || f.menerima);
  const tampilToko = !!f.q || filterToko;
  const pusat = await pusatPencarian(f, pengguna?.peran, pengguna?.id);
  const [{ produk, total }, toko, kota] = await Promise.all([
    filterToko ? Promise.resolve({ produk: [], total: 0 }) : cariKatalogProduk(f),
    tampilToko ? cariKatalogToko(f, pusat, 12) : Promise.resolve(null),
    daftarKota(),
  ]);

  return (
    <KerangkaPublik pengguna={pengguna}>
      <header className="grid gap-1">
        <h1 className="text-[28px] leading-9 font-bold">Jelajah</h1>
        <p className="max-w-[60ch] text-sm text-redup">Produk UMKM sekitar dan seberapa laku di toko titipan. Cari nama toko atau daerah untuk menemukan toko.</p>
      </header>

      <div className="grid items-start gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
        <PanelFilter aksi="/jelajah" nilai={{ ...f, urut: typeof sp.urut === "string" ? sp.urut : undefined }} kota={kota} jumlahAktif={jumlahFilter(f)}
          sumberLokasi={pusat?.sumber ?? null} placeholder="Cari produk, toko, atau daerah"
          bagian={["kategori", "harga", "rating", "verif", "merintis", "kota", "radius", "jenis", "komisi", "menerima"]}
          judulToko="Filter di bawah ini menampilkan toko" />

        <div className="grid min-w-0 gap-6">
          {toko && (
            <section aria-labelledby="judul-toko" className="grid gap-2">
              <div className="flex items-baseline justify-between gap-3">
                <h2 id="judul-toko" className="text-lg font-bold">Toko {f.q ? <>untuk “{f.q}”</> : "sesuai filter"}</h2>
                <span className="text-sm text-redup tabular-nums">{toko.total} toko</span>
              </div>
              {toko.toko.length ? (
                <DaftarToko label="Daftar toko">{toko.toko.map((t) => <BarisToko key={t.id} t={t} />)}</DaftarToko>
              ) : (
                <p className="rounded-2xl bg-white p-4 text-sm text-redup">Tidak ada toko yang cocok. Coba nama daerah lain atau longgarkan filter toko.</p>
              )}
            </section>
          )}

          {!filterToko && (
            <section aria-labelledby="judul-produk" className="grid gap-3">
              <div className="grid gap-1">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 id="judul-produk" className="text-lg font-bold">{f.q ? <>Produk untuk “{f.q}”</> : "Produk UMKM"}</h2>
                  <span className="text-sm text-redup tabular-nums">{total} produk</span>
                </div>
                <BarisUrutan dasar="/jelajah" params={sp} aktif={f.urutProduk}
                  pilihan={[{ nilai: "laku", label: "Paling laku" }, { nilai: "terbaru", label: "Terbaru" }, { nilai: "termurah", label: "Termurah" }, { nilai: "termahal", label: "Termahal" }]} />
              </div>
              {produk.length ? (
                <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 xl:grid-cols-4">
                  {produk.map((p) => <KartuProduk key={p.id} p={p} />)}
                </div>
              ) : (
                <KeadaanKosong ikon="paket" judul="Produk tidak ditemukan" deskripsi="Coba kata kunci lain atau kurangi filter."
                  aksi={<Link href="/jelajah" className={kelasTombol("garis")}>Atur ulang filter</Link>} />
              )}
            </section>
          )}
        </div>
      </div>
    </KerangkaPublik>
  );
}
