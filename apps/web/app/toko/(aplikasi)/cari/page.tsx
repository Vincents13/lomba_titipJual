import Link from "next/link";
import type { Metadata } from "next";
import { AjakTitip } from "@/components/kemitraan/ajakan";
import { KartuProduk } from "@/components/katalog/kartu";
import { BarisUrutan, PanelFilter } from "@/components/katalog/panel-filter";
import { KeadaanKosong } from "@/components/ui/keadaan-kosong";
import { kelasTombol } from "@/components/ui/gaya";
import { rupiah } from "@/lib/format/angka";
import { bacaFilter, jumlahFilter } from "@/lib/katalog/filter";
import { wajibPeran } from "@/server/auth/sesi";
import { cariKatalogProduk, daftarKota } from "@/server/alur/jelajah";
import { hubunganTokoDenganUmkm } from "@/server/kemitraan/ajakan";
import { buatKlienServer } from "@/server/supabase/server";

export const metadata: Metadata = { title: "Cari produk · TitipJual" };

type Param = Record<string, string | string[] | undefined>;
const LANGKAH = 24;

// Cari produk UMKM untuk toko: filter kategori, harga, tingkat laku, kota, terverifikasi, dan
// Sedang Merintis. Tombol Ajak titip mengirim ajakan; UMKM yang memutuskan menitip.
export default async function CariProduk({ searchParams }: { searchParams: Promise<Param> }) {
  const sp = await searchParams;
  const pengguna = await wajibPeran("toko");
  const f = bacaFilter(sp);
  const batas = Math.min(240, Math.max(LANGKAH, Number(sp.batas) || LANGKAH));
  const db = await buatKlienServer();
  const { data: tokoSaya } = await db.from("toko").select("menerima_titipan,kategori_diterima").eq("id", pengguna.id).maybeSingle();
  const [{ produk, total }, kota] = await Promise.all([
    cariKatalogProduk(f, { kategoriToko: tokoSaya?.kategori_diterima ?? [] }, batas),
    daftarKota(),
  ]);
  const hubungan = await hubunganTokoDenganUmkm(pengguna.id, [...new Set(produk.map((p) => p.umkm_id))]);

  const lagi = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && v && k !== "batas") lagi.set(k, v);
  lagi.set("batas", String(batas + LANGKAH));

  // Filter saat ini dibawa ke detail UMKM supaya tombol kembali tidak menghapusnya.
  const kueri = new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (typeof v === "string" && v ? [[k, v]] : []))).toString();
  return (
    <main className="mx-auto grid w-full max-w-6xl gap-4 px-4 py-6 lg:px-8">
      <header className="grid gap-1">
        <h1 className="text-[28px] leading-9 font-bold">Cari produk</h1>
        <p className="max-w-[62ch] text-sm text-redup">Temukan produk untuk rak tokomu. Tekan Ajak titip, lalu UMKM-nya bisa langsung menitipkan ke tokomu.</p>
      </header>
      {!tokoSaya?.menerima_titipan && (
        <p className="rounded-2xl bg-tunggu-latar p-4 text-sm text-tunggu">Tokomu sedang tidak menerima titipan, jadi ajakan belum bisa dikirim. Nyalakan di <Link href="/toko/profil?dari=cari" className="font-semibold underline">Profil toko</Link>.</p>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
        <PanelFilter aksi="/toko/cari" nilai={{ ...f, urut: typeof sp.urut === "string" ? sp.urut : undefined }} kota={kota} jumlahAktif={jumlahFilter(f)}
          sumberLokasi={null} placeholder="Nama produk, misal keripik"
          bagian={["kategori", "cocok", "rating", "harga", "verif", "merintis", "kota"]} />

        <section aria-labelledby="judul-hasil" className="grid min-w-0 gap-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <BarisUrutan dasar="/toko/cari" params={sp} aktif={f.urutProduk}
              pilihan={[{ nilai: "laku", label: "Paling laku" }, { nilai: "terbaru", label: "Terbaru" }, { nilai: "termurah", label: "Termurah" }, { nilai: "termahal", label: "Termahal" }]} />
            <h2 id="judul-hasil" className="text-sm text-redup tabular-nums">{total} produk</h2>
          </div>
          {produk.length === 0 ? (
            <KeadaanKosong ikon="cari" judul="Belum ada produk yang cocok" deskripsi="Ubah kata pencarian atau kurangi filter."
              aksi={<Link href="/toko/cari" className={kelasTombol("garis")}>Atur ulang filter</Link>} />
          ) : (
            <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 xl:grid-cols-4">
              {produk.map((p) => (
                <KartuProduk key={p.id} p={p} href={`/toko/cari/${p.umkm_id}${kueri ? `?dari=${encodeURIComponent(kueri)}` : ""}#produk-${p.id}`}
                  tambahan={<p className="text-[13px] text-hijau-tua">Bagian toko ±<strong className="tabular-nums">{rupiah(p.harga_jual - p.harga_setor_standar)}</strong></p>}
                  aksi={<AjakTitip umkmId={p.umkm_id} produkId={p.id} namaUmkm={p.umkm.nama_usaha} namaProduk={p.nama} hubungan={hubungan.get(p.umkm_id)} menerimaTitipan={tokoSaya?.menerima_titipan ?? false} />} />
              ))}
            </div>
          )}
          {total > produk.length && (
            <Link href={`/toko/cari?${lagi.toString()}`} scroll={false} className={kelasTombol("garis", false, "justify-self-center")}>Tampilkan lebih banyak</Link>
          )}
        </section>
      </div>
    </main>
  );
}
