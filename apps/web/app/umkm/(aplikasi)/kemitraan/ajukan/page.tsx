import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { FormKontrak } from "@/components/kemitraan/form-kontrak";
import { Lencana } from "@/components/kemitraan/lencana";
import { TautanKembali } from "@/components/kemitraan/rincian-kontrak";
import { Ikon } from "@/components/ui/ikon";
import { Pesan } from "@/components/ui/pesan";
import { LABEL_JENIS_TOKO, LABEL_KATEGORI_PRODUK, type JenisToko, type KategoriProduk } from "@/lib/profil/pilihan";
import { wajibPeran } from "@/server/auth/sesi";
import { ajukanKemitraan } from "@/server/kemitraan/actions";
import {
  ambilTokoTujuan,
  aturanReturBawaan,
  daftarTokoMenerima,
  kemitraanBerjalan,
  produkAktifUmkm,
} from "@/server/kemitraan/queries";

export const metadata: Metadata = { title: "Ajukan titip · TitipJual" };

// Ajukan titip ke toko. Tanpa ?toko= tampil daftar toko sementara; nanti halaman detail toko
// (fitur Cari toko) cukup menautkan ke /umkm/kemitraan/ajukan?toko=<id>.
export default async function HalamanAjukanTitip({ searchParams }: { searchParams: Promise<{ toko?: string }> }) {
  const pengguna = await wajibPeran("umkm");
  const { toko: tokoId } = await searchParams;

  if (!tokoId) {
    const daftar = await daftarTokoMenerima();
    return (
      <main className="mx-auto grid max-w-3xl grid-cols-1 gap-4 px-4 pt-3 pb-10 lg:px-8 lg:pt-6">
        <TautanKembali href="/umkm/kemitraan">Kemitraan</TautanKembali>
        <header>
          <h1 className="text-2xl leading-8 font-bold tracking-[-0.3px]">Pilih toko</h1>
          <p className="mt-1 text-sm text-redup">Toko yang sedang menerima titipan.</p>
        </header>
        {daftar.length === 0 && <Pesan jenis="info">Belum ada toko yang menerima titipan.</Pesan>}
        <ul className="grid gap-2.5">
          {daftar.map((t) => (
            <li key={t.id}>
              <Link
                href={`/umkm/kemitraan/ajukan?toko=${t.id}`}
                className="flex min-h-18 items-center gap-3 rounded-2xl bg-white p-4 shadow-halus transition-shadow hover:shadow-sedang focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-aksen-lembut text-aksen-tua">
                  <Ikon nama="toko" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-bold">{t.nama}</span>
                  <span className="block truncate text-[13px] text-redup">
                    {[LABEL_JENIS_TOKO[t.jenis as JenisToko], t.kelurahan, t.kota].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <Ikon nama="chevronKanan" ukuran={18} className="shrink-0 text-redup" />
              </Link>
            </li>
          ))}
        </ul>
      </main>
    );
  }

  const toko = await ambilTokoTujuan(tokoId);
  if (!toko) notFound();
  const berjalan = await kemitraanBerjalan(pengguna.id, toko.id);
  if (berjalan) redirect(`/umkm/kemitraan/${berjalan}`);

  const [produk, aturanBawaan] = await Promise.all([produkAktifUmkm(pengguna.id), aturanReturBawaan()]);
  const kategoriCocok = (k: KategoriProduk) => toko.kategoriDiterima.length === 0 || toko.kategoriDiterima.includes(k);

  return (
    <main className="mx-auto grid max-w-3xl grid-cols-1 gap-4 px-4 pt-3 lg:px-8 lg:pt-6 lg:pb-10">
      <TautanKembali href="/umkm/kemitraan/ajukan">Pilih toko lain</TautanKembali>
      <header>
        <h1 className="text-2xl leading-8 font-bold tracking-[-0.3px]">Ajukan titip</h1>
        <p className="mt-1 text-sm leading-5 text-redup">
          Isi kontrak versi 1. Kontrak berlaku setelah toko menyetujuinya, dan toko boleh mengusulkan perubahan.
        </p>
      </header>

      <section className="flex items-start gap-3 rounded-2xl bg-white p-4 shadow-halus">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-aksen-lembut text-aksen-tua">
          <Ikon nama="toko" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-bold">{toko.nama}</p>
          <p className="text-[13px] text-redup">
            {[LABEL_JENIS_TOKO[toko.jenis as JenisToko], toko.kelurahan, toko.kota].filter(Boolean).join(" · ")}
          </p>
          {toko.kategoriDiterima.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {toko.kategoriDiterima.map((k) => (
                <Lencana key={k} nada="netral">
                  {LABEL_KATEGORI_PRODUK[k]}
                </Lencana>
              ))}
            </div>
          )}
          {toko.komisiPersen !== null && (
            <p className="mt-2 text-[13px] text-redup">
              Toko ini biasa meminta bagian sekitar <span className="font-semibold text-tinta">{toko.komisiPersen}%</span>{" "}
              dari harga jual.
            </p>
          )}
        </div>
      </section>

      {!toko.menerimaTitipan ? (
        <Pesan jenis="galat">Toko ini sedang tidak menerima titipan. Pilih toko lain.</Pesan>
      ) : (
        <FormKontrak
          aksi={ajukanKemitraan}
          tersembunyi={{ tokoId: toko.id }}
          produk={produk.map((p) => ({ ...p, terpilih: produk.length === 1 || kategoriCocok(p.kategori) }))}
          awal={{
            jenisJatuhTempo: "saat_kunjungan",
            jatuhTempoHari: null,
            jatuhTempoTanggal: null,
            aturanRetur: toko.aturanRetur ?? aturanBawaan,
            catatan: "",
          }}
          kategoriDiterima={toko.kategoriDiterima}
          denganPesan
          labelKirim="Kirim pengajuan"
          keteranganKirim={`ke ${toko.nama}`}
        />
      )}
    </main>
  );
}
