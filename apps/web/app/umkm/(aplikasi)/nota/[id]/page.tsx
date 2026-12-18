import type { Metadata } from "next";
import { bacaAsal, tautanAsal } from "@/lib/navigasi/asal";
import { notFound } from "next/navigation";
import { TautanKembali } from "@/components/kemitraan/rincian-kontrak";
import { AksiNotaUmkm } from "@/components/nota/aksi-nota-umkm";
import { BagikanTautan } from "@/components/nota/bagikan-tautan";
import { RiwayatNota } from "@/components/nota/riwayat-nota";
import { StrukNota } from "@/components/nota/struk-nota";
import { TataLetakNota } from "@/components/nota/tata-letak-nota";
import { KakiCetak, KopCetak } from "@/components/nota/tombol-cetak";
import { PesanSekali } from "@/components/ui/pesan-sekali";
import { adalahUuid } from "@/lib/kemitraan/skema";
import { ambilNota } from "@/server/nota/queries";
import { ambilInfoBagikan } from "@/server/tautan/queries";

// Judul dokumen menjadi nama file bawaan saat disimpan sebagai PDF.
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const nota = adalahUuid(id) ? await ambilNota("umkm", id) : null;
  return { title: nota ? `Nota ${nota.nomor} · ${nota.namaToko} · TitipJual` : "Kunjungan · TitipJual" };
}

// Frame 07. HP: struk, aksi di bilah bawah, riwayat. Laptop: struk kiri, aksi dan riwayat kanan.
export default async function HalamanNotaUmkm({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ terkirim?: string | string[]; direvisi?: string | string[]; dari?: string | string[] }>;
}) {
  const [{ id }, { terkirim, direvisi, dari }] = await Promise.all([params, searchParams]);
  const kembali = tautanAsal("umkm", bacaAsal(dari), "riwayat");
  if (!adalahUuid(id)) notFound();
  const nota = await ambilNota("umkm", id);
  if (!nota) notFound();
  // Bagikan tautan untuk semua status kecuali lunas. Kepemilikan diperiksa lagi di dalamnya.
  // Tautan hanya berguna saat giliran toko: mengonfirmasi hitungan atau membayar. Saat toko sudah
  // menandai bayar, giliran UMKM mengecek uang, jadi panel bagikan disembunyikan.
  const bagikan =
    nota.status === "menunggu_konfirmasi" || nota.status === "belum_dibayar" ? await ambilInfoBagikan(nota.id) : null;

  return (
    <main className="mx-auto grid max-w-5xl grid-cols-1 gap-4 px-4 pt-3 lg:px-8 lg:pt-6 lg:pb-10 print:max-w-none print:gap-3 print:p-0">
      <KopCetak />
      <div className="contents print:hidden">
        <TautanKembali href={kembali.href}>{kembali.label}</TautanKembali>
      </div>
      <header className="print:hidden">
        <p className="text-[13px] font-bold text-aksen-tua">Rincian transaksi</p>
        <h1 className="mt-0.5 text-2xl leading-8 font-bold tracking-[-0.3px]">Detail kunjungan</h1>
      </header>

      {terkirim === "1" && (
        <PesanSekali hapus={["terkirim"]}>
          {nota.status === "menunggu_konfirmasi"
            ? `Kunjungan tersimpan dan dikirim ke ${nota.namaToko} untuk dikonfirmasi.`
            : `Kunjungan ke ${nota.namaToko} tersimpan dan masuk tagihan.`}
        </PesanSekali>
      )}
      {typeof direvisi === "string" && /^\d{1,4}$/.test(direvisi) && (
        <PesanSekali hapus={["direvisi"]}>
          Revisi versi {direvisi} terkirim ke {nota.namaToko} untuk dikonfirmasi.
        </PesanSekali>
      )}

      <TataLetakNota
        struk={<StrukNota nota={nota} peran="umkm" />}
        aksi={
          <AksiNotaUmkm
            notaId={nota.id}
            status={nota.status}
            alasanSanggah={nota.alasanSanggah}
            tandaBayar={nota.tandaBayar}
            lunasPada={nota.lunasPada}
            lunasOtomatisHari={nota.lunasOtomatisHari}
            tautanChat={nota.tokoTerdaftar ? `/umkm/kemitraan/${nota.kemitraanId}` : null}
          />
        }
        riwayat={<RiwayatNota peristiwa={nota.peristiwa} />}
        tambahan={
          bagikan && (
            <BagikanTautan
              notaId={nota.id}
              nomor={nota.nomor}
              total={nota.total}
              namaToko={nota.namaToko}
              namaUmkm={nota.namaUmkm}
              tokoTerdaftar={bagikan.tokoTerdaftar}
              noWa={bagikan.noWa}
              tautanAktif={bagikan.tautanAktif}
            />
          )
        }
      />
      <KakiCetak />
    </main>
  );
}
