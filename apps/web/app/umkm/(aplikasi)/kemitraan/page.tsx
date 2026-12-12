import type { Metadata } from "next";
import Link from "next/link";
import { DaftarKemitraan } from "@/components/kemitraan/daftar-kemitraan";
import { TautanKembali } from "@/components/kemitraan/rincian-kontrak";
import { Ikon } from "@/components/ui/ikon";
import { kelasTombol } from "@/components/ui/gaya";
import { wajibPeran } from "@/server/auth/sesi";
import { daftarKemitraanSaya } from "@/server/kemitraan/queries";
import { ajakanMenungguUmkm } from "@/server/kemitraan/ajakan";
import { Pesan } from "@/components/ui/pesan";

export const metadata: Metadata = { title: "Kemitraan · TitipJual" };

export default async function HalamanKemitraanUmkm({ searchParams }: { searchParams: Promise<{ ajakan?: string }> }) {
  const pengguna = await wajibPeran("umkm");
  const [daftar, ajakan, param] = await Promise.all([daftarKemitraanSaya(pengguna), ajakanMenungguUmkm(pengguna.id), searchParams]);

  return (
    <main className="mx-auto grid max-w-5xl gap-4 px-4 pt-3 pb-24 lg:px-8 lg:pt-6 lg:pb-10">
      <TautanKembali href="/umkm">Beranda</TautanKembali>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl leading-8 font-bold tracking-[-0.3px]">Kemitraan</h1>
          <p className="mt-1 text-sm text-redup">Pengajuan titip dan kontrak dengan toko.</p>
        </div>
        <Link href="/umkm/kemitraan/ajukan" className={kelasTombol("utama")}>
          <Ikon nama="plus" />
          Ajukan titip
        </Link>
      </header>

      {param.ajakan === "ditolak" && <Pesan jenis="info">Ajakan ditolak. Toko sudah diberi tahu.</Pesan>}

      {ajakan.length > 0 && (
        <section aria-labelledby="judul-ajakan" className="grid gap-2.5">
          <h2 id="judul-ajakan" className="flex items-center gap-2 text-sm font-bold text-redup">
            Ajakan dari toko
            <span className="rounded-full bg-white px-2 py-0.5 text-xs text-tinta ring-1 ring-garis">{ajakan.length}</span>
          </h2>
          <ul className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
            {ajakan.map((a) => (
              <li key={a.id}>
                <Link
                  href={`/umkm/kemitraan/ajukan?ajakan=${a.id}`}
                  className="flex min-h-18 items-center gap-3 rounded-2xl border border-aksen bg-white p-4 shadow-halus transition-shadow hover:shadow-sedang focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-aksen-lembut text-aksen-tua">
                    <Ikon nama="kirim" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-bold">{a.namaToko}</span>
                    <span className="block truncate text-[13px] text-redup">
                      {a.namaProduk ? `Tertarik dengan ${a.namaProduk}` : "Ingin menerima titipanmu"}
                      {a.wilayahToko ? ` · ${a.wilayahToko}` : ""}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-semibold text-aksen-tua">Tanggapi</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <DaftarKemitraan
        daftar={daftar}
        dasar="/umkm/kemitraan"
        kosong={
          <div className="grid justify-items-center gap-2 rounded-2xl bg-white px-6 py-10 text-center shadow-halus">
            <span className="grid size-12 place-items-center rounded-2xl bg-aksen-lembut text-aksen-tua">
              <Ikon nama="toko" />
            </span>
            <p className="text-base font-bold">Belum ada kemitraan</p>
            <p className="max-w-sm text-sm text-redup">
              Ajukan titip ke toko, sepakati harga setor per produk, lalu mulai antar barang.
            </p>
          </div>
        }
      />
    </main>
  );
}
