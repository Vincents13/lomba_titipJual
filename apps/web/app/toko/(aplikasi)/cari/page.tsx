import { teksReputasi } from "@/lib/reputasi/format";
import Link from "next/link";
import { cariProdukUmkm } from "@/server/katalog/queries";
import { KATEGORI_PRODUK, LABEL_KATEGORI_PRODUK } from "@/lib/profil/pilihan";
import { rupiah } from "@/lib/format/angka";
import { kelasMasukan, kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { LencanaTerverifikasi } from "@/components/ui/lencana-terverifikasi";
import { AjakTitip } from "@/components/kemitraan/ajakan";
import { wajibPeran } from "@/server/auth/sesi";
import { hubunganTokoDenganUmkm } from "@/server/kemitraan/ajakan";
import { buatKlienServer } from "@/server/supabase/server";

export default async function CariProdukPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const ambil = (k: string) => typeof params[k] === "string" ? params[k] : undefined;
  const hasil = await cariProdukUmkm({ q: ambil("q"), kategori: ambil("kategori"), cocok: ambil("cocok"), halaman: ambil("halaman"), merintis: ambil("merintis") });
  const { produk, total, q, kategori, cocok, halaman, ukuran, merintis } = hasil;
  const pengguna = await wajibPeran("toko");
  const db = await buatKlienServer();
  const [hubungan, { data: tokoSaya }] = await Promise.all([
    hubunganTokoDenganUmkm(pengguna.id, [...new Set(produk.map(p => p.umkm_id))]),
    db.from("toko").select("menerima_titipan").eq("id", pengguna.id).maybeSingle(),
  ]);
  const halamanTotal = Math.max(1, Math.ceil(total / ukuran));
  function tautan(n: number) {
    const p = new URLSearchParams({ halaman: String(n) });
    if (q) p.set("q", q);
    if (kategori) p.set("kategori", kategori);
    if (merintis) p.set("merintis", "1");
    if (cocok) p.set("cocok", "1");
    return `/toko/cari?${p.toString()}`;
  }
  return (
    <main className="mx-auto max-w-6xl space-y-5 px-4 py-6 lg:px-8 lg:py-8">
      <header>
        <p className="text-sm font-semibold text-aksen-tua">Temukan produk lokal</p>
        <h1 className="text-2xl font-bold">Cari produk UMKM</h1>
        <p className="mt-1 text-sm text-redup">Temukan produk untuk rak tokomu. Tekan <strong className="font-semibold text-tinta">Ajak titip</strong> agar UMKM-nya mengajukan titip ke tokomu.</p>
      </header>
      <form action="/toko/cari" method="get" className="space-y-4 rounded-2xl bg-white p-4 shadow-halus">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-sm font-semibold">Nama produk
            <input name="q" type="search" maxLength={80} defaultValue={q} placeholder="Contoh: Keripik Tempe" className={kelasMasukan} />
          </label>
          <label className="space-y-1 text-sm font-semibold">Kategori
            <select name="kategori" defaultValue={kategori ?? ""} className={kelasMasukan}>
              <option value="">Semua kategori</option>
              {KATEGORI_PRODUK.map(k => <option key={k} value={k}>{LABEL_KATEGORI_PRODUK[k]}</option>)}
            </select>
          </label>
        </div>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" name="cocok" value="1" defaultChecked={cocok} className="size-5 accent-aksen" />
          Hanya kategori yang diterima toko saya
        </label>
        <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="merintis" value="1" defaultChecked={merintis} className="size-5 accent-aksen" /> Sedang Merintis — dukung UMKM kecil</label>
        <div className="flex flex-wrap gap-2">
          <button className={kelasTombol()} type="submit"><Ikon nama="cari" /> Cari produk</button>
          <Link className={kelasTombol("garis")} href="/toko/cari">Reset filter</Link>
        </div>
      </form>
      <section aria-label="Hasil pencarian">
        <h2 className="mb-3 text-sm font-semibold text-redup">{total} produk ditemukan</h2>
        {produk.length === 0 ? (
          <div className="rounded-2xl bg-white p-8 text-center shadow-halus">
            <Ikon nama="cari" ukuran={32} className="mx-auto mb-3 text-aksen" />
            <h3 className="font-bold">Belum ada produk yang cocok</h3>
            <p className="mt-2 text-sm text-redup">Ubah kata pencarian atau kurangi filter kategori.</p>
            <Link href="/toko/cari" className={kelasTombol("garis", false, "mt-4")}>Reset filter</Link>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {produk.map(p => (
              <article key={p.id} className="min-w-0 space-y-4 rounded-2xl bg-white p-4 shadow-halus">
                <div className="flex items-start gap-3">
                  {p.fotoUrl ? <img src={p.fotoUrl} alt={`Foto ${p.nama}`} loading="lazy" className="size-24 shrink-0 rounded-xl object-cover" /> :
                    <div className="grid size-24 shrink-0 place-items-center rounded-xl bg-krem text-redup"><Ikon nama="paket" ukuran={30} /></div>}
                  <div className="min-w-0 space-y-1">
                    <h3 className="break-words font-bold">{p.nama}</h3>
                    <p className="break-words text-sm text-redup"><Link href={`/profil/umkm/${p.umkm_id}`} className="font-semibold text-aksen-tua underline underline-offset-2">{p.umkm?.nama_usaha}</Link> · {p.umkm?.kelurahan}, {p.umkm?.kota}</p>
                    <p className="text-sm text-redup">{LABEL_KATEGORI_PRODUK[p.kategori]} · Tahan {p.masa_simpan_hari} hari</p>
                    {p.umkm?.terverifikasi_pada && <span className="mr-1 inline-block align-middle"><LencanaTerverifikasi kecil /></span>}
                    {p.merintis && <span className="inline-block rounded-md bg-[#FBE6DA] px-2 py-1 text-xs font-semibold text-[#9A3F14]">Sedang Merintis</span>}
                    <p className="text-xs text-redup">{teksReputasi(p.reputasi,"umkm")}</p>
                    <span className={`inline-block rounded-md px-2 py-1 text-xs font-semibold ${p.cocok ? "bg-sukses-latar text-sukses" : "bg-krem text-redup"}`}>
                      {p.cocok ? "Kategori sesuai" : "Di luar kategori toko"}
                    </span>
                  </div>
                </div>
                {p.deskripsi && <p className="break-words text-sm text-redup">{p.deskripsi}</p>}
                <div className="grid grid-cols-2 gap-3 border-t border-garis pt-3 text-sm">
                  <div><p className="text-redup">Harga jual</p><p className="font-bold">{rupiah(p.harga_jual)}</p></div>
                  <div><p className="text-redup">Harga setor standar</p><p className="font-bold">{rupiah(p.harga_setor_standar)}</p></div>
                </div>
                <p className="rounded-lg bg-aksen-lembut p-3 text-sm font-bold text-aksen-lembut-teks">Perkiraan bagian toko {rupiah(p.harga_jual - p.harga_setor_standar)}/{p.satuan}</p>
                <p className="text-xs text-redup">Harga final mengikuti kesepakatan. PIRT: {p.no_pirt || "Belum dicantumkan"} · Halal: {p.sertifikat_halal || "Belum dicantumkan"}</p>
                <AjakTitip umkmId={p.umkm_id} produkId={p.id} namaUmkm={p.umkm?.nama_usaha ?? "UMKM"} hubungan={hubungan.get(p.umkm_id)} menerimaTitipan={tokoSaya?.menerima_titipan ?? false} />
                <Link href={`/profil/umkm/${p.umkm_id}?lapor=1#lapor`} className="block text-center text-xs font-semibold text-redup underline-offset-2 hover:text-bahaya hover:underline">
                  Ada data yang tidak sesuai? Laporkan {p.umkm?.nama_usaha ?? "UMKM ini"}
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>
      {(halamanTotal > 1 || halaman > 1) && <nav aria-label="Halaman hasil" className="flex flex-wrap items-center justify-between gap-3">
        {halaman > 1 ? <Link href={tautan(halaman - 1)} className={kelasTombol("garis")}>Sebelumnya</Link> : <span />}
        <p className="text-sm text-redup">Halaman {halaman} dari {halamanTotal}</p>
        {halaman < halamanTotal ? <Link href={tautan(halaman + 1)} className={kelasTombol("garis")}>Berikutnya</Link> : <span />}
      </nav>}
    </main>
  );
}
