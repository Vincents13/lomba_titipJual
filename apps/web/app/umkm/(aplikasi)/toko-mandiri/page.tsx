import type { Metadata } from "next";
import Link from "next/link";
import { Lencana } from "@/components/kemitraan/lencana";
import { TautanKembali } from "@/components/kemitraan/rincian-kontrak";
import { kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { teksJatuhTempo } from "@/lib/kemitraan/format";
import { wajibPeran } from "@/server/auth/sesi";
import { daftarTokoMandiri } from "@/server/toko-mandiri/queries";

export const metadata: Metadata = { title: "Toko mandiri · TitipJual" };

// Toko langganan tanpa akun yang dicatat sendiri oleh UMKM.
export default async function HalamanTokoMandiri() {
  const pengguna = await wajibPeran("umkm");
  const daftar = await daftarTokoMandiri(pengguna.id);
  const aktif = daftar.filter((k) => k.status === "aktif");
  const berakhir = daftar.filter((k) => k.status !== "aktif");

  return (
    <main className="mx-auto grid max-w-5xl grid-cols-1 gap-4 px-4 pt-3 pb-24 lg:px-8 lg:pt-6 lg:pb-10">
      <TautanKembali href="/umkm">Beranda</TautanKembali>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl leading-8 font-bold tracking-[-0.3px]">Toko mandiri</h1>
          <p className="mt-1 text-sm text-redup">Toko langganan yang tidak memakai aplikasi. Hanya kamu yang bisa melihatnya.</p>
        </div>
        <Link href="/umkm/toko-mandiri/baru" className={kelasTombol("utama", false, "hidden lg:inline-flex")}>
          <Ikon nama="plus" />
          Catat toko
        </Link>
      </header>

      {daftar.length === 0 && (
        <div className="grid justify-items-center gap-2 rounded-2xl bg-white px-6 py-10 text-center shadow-halus">
          <span className="grid size-12 place-items-center rounded-2xl bg-aksen-lembut text-aksen-tua">
            <Ikon nama="toko" />
          </span>
          <p className="text-base font-bold">Belum ada toko mandiri</p>
          <p className="max-w-sm text-sm text-redup">
            Catat warung atau toko langganan beserta harga setor yang disepakati. Toko melihat hitungannya lewat
            tautan nota, tanpa perlu mendaftar.
          </p>
        </div>
      )}

      {[
        { judul: "Aktif", isi: aktif },
        { judul: "Sudah berakhir", isi: berakhir },
      ]
        .filter((g) => g.isi.length > 0)
        .map((g) => (
          <section key={g.judul} className="grid gap-2.5">
            <h2 className="text-sm font-bold text-redup">
              {g.judul} <span className="font-semibold">· {g.isi.length}</span>
            </h2>
            <ul className="grid gap-2.5 lg:grid-cols-2">
              {g.isi.map((k) => (
                <li key={k.id}>
                  <Link
                    href={`/umkm/toko-mandiri/${k.id}`}
                    className="flex min-h-18 items-center gap-3 rounded-2xl bg-white p-4 shadow-halus transition-shadow hover:shadow-sedang focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen"
                  >
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-aksen-lembut text-aksen-tua">
                      <Ikon nama="toko" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-[15px] font-bold">{k.toko.nama}</span>
                        {k.status !== "aktif" && <Lencana nada="netral">Berakhir</Lencana>}
                      </span>
                      <span className="block truncate text-[13px] text-redup">
                        {[
                          k.berlaku ? `${k.berlaku.item.length} produk` : null,
                          k.berlaku
                            ? teksJatuhTempo(k.berlaku.jenisJatuhTempo, k.berlaku.jatuhTempoHari, k.berlaku.jatuhTempoTanggal)
                            : null,
                          k.toko.alamat || null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </span>
                    <Ikon nama="chevronKanan" ukuran={18} className="shrink-0 text-redup" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}

      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-garis bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
        <Link href="/umkm/toko-mandiri/baru" className={kelasTombol("utama", true)}>
          <Ikon nama="plus" />
          Catat toko
        </Link>
      </div>
    </main>
  );
}
