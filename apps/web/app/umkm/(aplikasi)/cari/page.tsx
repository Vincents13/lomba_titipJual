import Link from "next/link";
import type { Metadata } from "next";
import { HasilCari } from "@/components/cari/hasil-cari";
import { BarisUrutan, PanelFilter } from "@/components/katalog/panel-filter";
import { kelasTombol } from "@/components/ui/gaya";
import { radiusAwal } from "@/lib/cari/radius";
import { bacaFilter, jumlahFilter } from "@/lib/katalog/filter";
import { wajibPeran } from "@/server/auth/sesi";
import { cariKatalogToko, daftarKota, pusatPencarian } from "@/server/alur/jelajah";
import { daftarProdukSaya } from "@/server/produk/queries";

export const metadata: Metadata = { title: "Cari toko · TitipJual" };

type Param = Record<string, string | string[] | undefined>;

// Cari toko untuk UMKM. Jarak diukur dari pin lokasi usaha (RPC, tetap privat). Produk yang dipilih
// dipakai untuk cek cocok harga dengan komisi toko dan saran jarak sesuai masa simpan.
export default async function CariToko({ searchParams }: { searchParams: Promise<Param> }) {
  const sp = await searchParams;
  const pengguna = await wajibPeran("umkm");
  const f = bacaFilter(sp);
  const produk = (await daftarProdukSaya()).filter((p) => p.aktif);
  const pilihan = produk.find((p) => p.id === sp.produk) ?? produk[0] ?? null;
  const pusat = await pusatPencarian({ ...f, lat: undefined, lng: undefined }, "umkm", pengguna.id);
  const [{ toko, total }, kota] = await Promise.all([cariKatalogToko(f, pusat, 60), daftarKota()]);
  const tersembunyi: Record<string, string> = pilihan ? { produk: pilihan.id } : {};

  function tautanProduk(id: string) {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && v && k !== "produk") p.set(k, v);
    p.set("produk", id);
    return `/umkm/cari?${p.toString()}`;
  }

  return (
    <main className="mx-auto grid w-full max-w-6xl gap-4 px-4 py-6 lg:px-8">
      <header className="grid gap-1">
        <h1 className="text-[28px] leading-9 font-bold">Cari toko</h1>
        <p className="text-sm text-redup">Toko di sekitar lokasi usahamu. Pilih produk untuk melihat toko yang cocok dengan harganya.</p>
      </header>

      {!pusat && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-tunggu-latar p-4 text-sm text-tunggu">
          <p>Lokasi usahamu belum ditandai, jadi jarak ke toko belum bisa dihitung.</p>
          <Link href="/umkm/akun/profil?dari=cari" className={kelasTombol("garis", false, "min-h-10 bg-white px-4 text-sm")}>Tandai lokasi</Link>
        </div>
      )}

      {produk.length > 1 && (
        <nav aria-label="Pilih produk" className="-mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:px-0">
          {produk.map((p) => (
            <Link key={p.id} href={tautanProduk(p.id)} aria-current={pilihan?.id === p.id ? "true" : undefined}
              className={`inline-flex min-h-10 shrink-0 items-center rounded-full border px-4 text-sm ${pilihan?.id === p.id ? "border-tinta bg-tinta font-semibold text-white" : "border-garis-isian/60 bg-white"}`}>
              {p.nama}
            </Link>
          ))}
        </nav>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="grid content-start gap-2">
          <PanelFilter aksi="/umkm/cari" nilai={{ ...f, urut: typeof sp.urut === "string" ? sp.urut : undefined }} kota={kota} jumlahAktif={jumlahFilter(f)}
            sumberLokasi={pusat ? "profil" : null} tersembunyi={tersembunyi} placeholder="Nama toko atau daerah"
            bagian={["radius", "jenis", "komisi", "rating", "verif", "menerima", "kategori", "kota"]} />
          {pilihan && pusat && !f.radius && (
            <p className="hidden text-[12px] text-samar lg:block">Saran untuk {pilihan.nama} (tahan {pilihan.masa_simpan_hari} hari): toko dalam {radiusAwal(pilihan.masa_simpan_hari)} km.</p>
          )}
        </div>
        <div className="grid min-w-0 gap-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <BarisUrutan dasar="/umkm/cari" params={sp} aktif={f.urutToko === "relevan" && pusat ? "terdekat" : f.urutToko}
              pilihan={[{ nilai: "terdekat", label: "Terdekat" }, { nilai: "laku", label: "Paling laku" }, { nilai: "komisi", label: "Komisi terendah" }]} />
            <span className="text-sm text-redup tabular-nums">{total} toko</span>
          </div>
          <HasilCari toko={toko} pusat={pusat} radius={f.radius}
            kueri={new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (typeof v === "string" && v ? [[k, v]] : []))).toString()}
            produk={pilihan ? { id: pilihan.id, nama: pilihan.nama, kategori: pilihan.kategori, satuan: pilihan.satuan, harga_jual: pilihan.harga_jual, harga_setor_standar: pilihan.harga_setor_standar, modal: pilihan.modal } : null} />
        </div>
      </div>
    </main>
  );
}
