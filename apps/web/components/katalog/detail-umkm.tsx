import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { TombolWa } from "@/components/alur/bersama";
import { Foto, LabelMerintis, NilaiProduk } from "@/components/alur/jelajah";
import { AjakTitip } from "@/components/kemitraan/ajakan";
import { TombolLapor } from "@/components/laporan/tombol-lapor";
import { LencanaTerverifikasi } from "@/components/ui/lencana-terverifikasi";
import { kelasTombol } from "@/components/ui/gaya";
import { rupiah } from "@/lib/format/angka";
import { LABEL_KATEGORI_PRODUK } from "@/lib/profil/pilihan";
import { ambilPengguna } from "@/server/auth/sesi";
import { detailJelajahUmkm } from "@/server/alur/jelajah";
import { hubunganTokoDenganUmkm } from "@/server/kemitraan/ajakan";
import { buatKlienServer } from "@/server/supabase/server";

// Isi profil UMKM dan produknya, dipakai di katalog publik (/jelajah/umkm/[id]) dan di aplikasi toko
// (/toko/cari/[id]) supaya toko tetap di dalam ruang kerjanya dan tombol kembali ke Cari produk.
export async function IsiDetailUmkm({ id, lapor, kembali, bungkus }: {
  id: string;
  lapor?: string;
  kembali: { href: string; label: string };
  bungkus: (isi: ReactNode) => ReactNode;
}) {
  const [data, pengguna] = await Promise.all([detailJelajahUmkm(id), ambilPengguna()]);
  if (!data) notFound();
  const { umkm: u, produk, merintis } = data;
  const milikSaya = pengguna?.id === id;
  const db = await buatKlienServer();
  const [noWa, hubungan, menerima] = await Promise.all([
    pengguna?.peran && !milikSaya ? db.rpc("nomor_wa", { p_pengguna: id }).then((r) => r.data) : Promise.resolve(null),
    pengguna?.peran === "toko" ? hubunganTokoDenganUmkm(pengguna.id, [id]).then((m) => m.get(id)) : Promise.resolve(undefined),
    pengguna?.peran === "toko" ? db.from("toko").select("menerima_titipan").eq("id", pengguna.id).maybeSingle().then((r) => r.data?.menerima_titipan ?? false) : Promise.resolve(false),
  ]);

  return (
    bungkus(<>
      <Link href={kembali.href} className="inline-flex min-h-11 w-fit items-center text-sm font-semibold text-aksen-tua">← {kembali.label}</Link>
      <section className="grid gap-2 rounded-2xl bg-white p-4">
        <div className="flex flex-wrap items-center gap-2"><h1 className="text-[28px] leading-9 font-bold">{u.nama_usaha}</h1>{u.terverifikasi_pada && <LencanaTerverifikasi />}</div>
        <p className="text-sm text-redup">{[u.kelurahan, u.kota].filter(Boolean).join(", ")}</p>
        {merintis && <LabelMerintis />}
        {u.deskripsi && <p className="text-sm">{u.deskripsi}</p>}
        <div className="flex flex-wrap gap-2">
          <TombolWa noWa={noWa} pesan={`Halo ${u.nama_usaha}, saya lihat produk Anda di TitipJual.`} kecil />
          {!pengguna && <Link href={`/masuk?lanjut=${encodeURIComponent(`/jelajah/umkm/${id}`)}`} className={kelasTombol("garis", false, "min-h-11 text-sm")}>Masuk untuk ajak titip</Link>}
        </div>
      </section>
      <h2 className="text-lg font-bold">Produk</h2>
      <ul className="grid gap-3 md:grid-cols-2">
        {produk.map((p) => (
          <li key={p.id} id={`produk-${p.id}`} className="grid gap-3 rounded-2xl bg-white p-4 target:ring-2 target:ring-aksen">
            <div className="flex gap-3">
              <Foto url={p.fotoUrl} alt={`Foto ${p.nama}`} ikon="paket" className="size-24 shrink-0 rounded-xl" />
              <div className="grid min-w-0 content-start gap-1">
                <strong>{p.nama}</strong>
                <p className="text-sm font-semibold">{rupiah(p.harga_jual)}/{p.satuan}</p>
                <p className="text-[13px] text-redup">{LABEL_KATEGORI_PRODUK[p.kategori]} · tahan {p.masa_simpan_hari} hari</p>
                <p className="text-[12px] text-samar">PIRT: {p.no_pirt || "-"} · Halal: {p.sertifikat_halal || "-"}</p>
              </div>
            </div>
            {p.galeri.length > 0 && (
              <ul className="flex gap-2 overflow-x-auto" aria-label={`Foto lain ${p.nama}`}>
                {p.galeri.map((url) => (
                  <li key={url} className="shrink-0"><Foto url={url} alt={`Foto ${p.nama}`} ikon="paket" className="size-20 rounded-xl" /></li>
                ))}
              </ul>
            )}
            {p.deskripsi && <p className="text-sm text-redup">{p.deskripsi}</p>}
            <NilaiProduk nilai={p.nilai} />
            {pengguna?.peran === "toko" && (
              <AjakTitip umkmId={id} produkId={p.id} namaUmkm={u.nama_usaha} namaProduk={p.nama} hubungan={hubungan} menerimaTitipan={menerima} />
            )}
          </li>
        ))}
      </ul>
      {pengguna?.peran && !milikSaya && <TombolLapor terlaporId={id} nama={u.nama_usaha} terbuka={lapor === "1"} />}
    </>)
  );
}
