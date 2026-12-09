import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Lencana } from "@/components/kemitraan/lencana";
import { IsiVersi, KartuBagian, LencanaVersi, RiwayatVersi, TautanKembali } from "@/components/kemitraan/rincian-kontrak";
import { TombolAkhiri } from "@/components/kemitraan/tombol-kontrak";
import { kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { Pesan } from "@/components/ui/pesan";
import { tanggalPendek } from "@/lib/format/tanggal";
import { wajibPeran } from "@/server/auth/sesi";
import { ambilKemitraanMandiri } from "@/server/toko-mandiri/queries";

export const metadata: Metadata = { title: "Toko mandiri · TitipJual" };

function Baris({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-0.5">
      <dt className="text-[13px] text-redup">{label}</dt>
      <dd className="text-sm font-semibold break-words">{children}</dd>
    </div>
  );
}

export default async function HalamanDetailTokoMandiri({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ baru?: string }>;
}) {
  await wajibPeran("umkm");
  const [{ id }, { baru }] = await Promise.all([params, searchParams]);
  const k = await ambilKemitraanMandiri(id);
  if (!k) notFound();
  const aktif = k.status === "aktif";
  const t = k.toko;

  return (
    <main className="mx-auto grid max-w-3xl grid-cols-1 gap-4 px-4 pt-3 pb-8 lg:px-8 lg:pt-6">
      <TautanKembali href="/umkm/toko-mandiri">Semua toko mandiri</TautanKembali>
      <header>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl leading-8 font-bold tracking-[-0.3px] break-words">{t.nama}</h1>
          <Lencana nada={aktif ? "sukses" : "netral"}>{aktif ? "Aktif" : "Berakhir"}</Lencana>
        </div>
        <p className="mt-1 text-sm text-redup">
          Toko mandiri · dicatat {tanggalPendek(k.dibuatPada)}
          {k.diakhiriPada && ` · berakhir ${tanggalPendek(k.diakhiriPada)}`}
        </p>
      </header>

      {baru && aktif && <Pesan jenis="sukses">Toko tercatat. Kesepakatan versi 1 langsung berlaku.</Pesan>}

      <KartuBagian
        judul="Data toko"
        tambahan={
          aktif ? (
            <Link
              href={`/umkm/toko-mandiri/${k.id}/data`}
              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-aksen-tua"
            >
              <Ikon nama="pensil" ukuran={16} />
              Ubah
            </Link>
          ) : null
        }
      >
        <dl className="grid gap-3 sm:grid-cols-2">
          <Baris label="Pemilik">{t.namaPemilik || "–"}</Baris>
          <Baris label="WhatsApp">
            {t.noWa ? (
              <a href={`https://wa.me/${t.noWa}`} className="text-aksen-tua underline-offset-2 hover:underline">
                0{t.noWa.replace(/^62/, "")}
              </a>
            ) : (
              "–"
            )}
          </Baris>
          <Baris label="Alamat">{t.alamat || "–"}</Baris>
          <Baris label="Pin toko">{t.adaLokasi ? "Sudah ditandai" : "Belum ada"}</Baris>
          {t.catatan && (
            <div className="sm:col-span-2">
              <Baris label="Catatan">{t.catatan}</Baris>
            </div>
          )}
        </dl>
      </KartuBagian>

      {k.berlaku && (
        <KartuBagian
          judul={`Kesepakatan · versi ${k.berlaku.versi}`}
          tambahan={<LencanaVersi status="disetujui" berlaku={aktif} />}
        >
          <p className="-mt-1 mb-3 text-[13px] text-redup">
            Kamu catat sendiri{k.berlaku.berlakuSejak && `, berlaku sejak ${tanggalPendek(k.berlaku.berlakuSejak)}`}.
            Pengantaran baru mengunci harga dari versi ini.
          </p>
          <IsiVersi versi={k.berlaku} />
        </KartuBagian>
      )}

      {aktif && (
        <div className="grid gap-2 rounded-2xl bg-white p-3 shadow-halus sm:flex sm:items-center sm:justify-between">
          <Link href={`/umkm/toko-mandiri/${k.id}/ubah`} className={kelasTombol("garis", true, "sm:w-auto")}>
            <Ikon nama="pensil" />
            Ubah kesepakatan
          </Link>
          <TombolAkhiri kemitraanId={k.id} />
        </div>
      )}

      {k.versi.length > 0 && (
        <KartuBagian judul="Riwayat kesepakatan">
          <RiwayatVersi versi={k.versi} berlakuId={aktif ? (k.berlaku?.id ?? null) : null} namaPengusul={() => "olehmu"} kata="Dicatat" />
        </KartuBagian>
      )}
    </main>
  );
}
