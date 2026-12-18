import type { Metadata } from "next";
import { bacaAsal, tautanAsal } from "@/lib/navigasi/asal";
import { PesanSekali } from "@/components/ui/pesan-sekali";
import { notFound } from "next/navigation";
import { TautanKembali } from "@/components/kemitraan/rincian-kontrak";
import { AksiNotaToko } from "@/components/nota/aksi-nota-toko";
import { RiwayatNota } from "@/components/nota/riwayat-nota";
import { StrukNota } from "@/components/nota/struk-nota";
import { TataLetakNota } from "@/components/nota/tata-letak-nota";
import { KakiCetak, KopCetak } from "@/components/nota/tombol-cetak";
import { tanggalPendek } from "@/lib/format/tanggal";
import { adalahUuid } from "@/lib/kemitraan/skema";
import { ambilNota } from "@/server/nota/queries";

// Judul dokumen menjadi nama file bawaan saat disimpan sebagai PDF.
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const nota = adalahUuid(id) ? await ambilNota("toko", id) : null;
  return { title: nota ? `Nota ${nota.nomor} · ${nota.namaToko} · TitipJual` : "Kunjungan · TitipJual" };
}

// Frame 03. Tata letak sama dengan detail nota UMKM: struk kiri, aksi dan riwayat kanan.
export default async function HalamanNotaToko({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ dikonfirmasi?: string | string[]; disanggah?: string | string[]; dibayar?: string | string[]; dari?: string | string[] }>;
}) {
  const [{ id }, { dikonfirmasi, disanggah, dibayar, dari }] = await Promise.all([params, searchParams]);
  const kembali = tautanAsal("toko", bacaAsal(dari), "beranda");
  if (!adalahUuid(id)) notFound();
  const nota = await ambilNota("toko", id);
  if (!nota) notFound();

  return (
    <main className="mx-auto grid max-w-5xl grid-cols-1 gap-4 px-4 pt-3 lg:px-8 lg:pt-6 lg:pb-10 print:max-w-none print:gap-3 print:p-0">
      <KopCetak />
      <div className="contents print:hidden">
        <TautanKembali href={kembali.href}>{kembali.label}</TautanKembali>
      </div>
      <header className="print:hidden">
        <p className="text-[13px] font-bold text-aksen-tua">Dari {nota.namaUmkm}</p>
        <h1 className="mt-0.5 text-2xl leading-8 font-bold tracking-[-0.3px]">
          {nota.status === "menunggu_konfirmasi" ? "Konfirmasi kunjungan" : "Detail kunjungan"}
        </h1>
      </header>

      {dikonfirmasi === "1" && nota.status === "lunas" && (
        // Nota Rp0 (semua barang ditarik atau tidak ada yang laku) langsung lunas saat dikonfirmasi.
        <PesanSekali hapus={["dikonfirmasi"]}>Kunjungan dikonfirmasi. Tidak ada yang laku, jadi tidak ada tagihan.</PesanSekali>
      )}
      {dikonfirmasi === "1" && nota.status !== "lunas" && nota.jatuhTempo && (
        <PesanSekali hapus={["dikonfirmasi"]}>Kunjungan dikonfirmasi. Masuk tagihan {tanggalPendek(nota.jatuhTempo)}.</PesanSekali>
      )}
      {disanggah === "1" && <PesanSekali hapus={["disanggah"]}>Selisih terkirim ke UMKM.</PesanSekali>}
      {dibayar === "1" && <PesanSekali hapus={["dibayar"]}>Pembayaran ditandai. UMKM akan mengecek uangnya.</PesanSekali>}

      <TataLetakNota
        struk={<StrukNota nota={nota} peran="toko" />}
        aksi={
          <AksiNotaToko
            notaId={nota.id}
            nomor={nota.nomor}
            total={nota.total}
            versi={nota.versi}
            status={nota.status}
            statusTampil={nota.statusTampil}
            jatuhTempo={nota.jatuhTempo}
            tandaBayar={nota.tandaBayar}
            lunasOtomatisHari={nota.lunasOtomatisHari}
            lunasPada={nota.lunasPada}
            alasanBelumDiterima={nota.alasanBelumDiterima}
            tautanChat={`/toko/pengajuan/${nota.kemitraanId}`}
            produkSanggah={nota.produkSanggah}
          />
        }
        riwayat={<RiwayatNota peristiwa={nota.peristiwa} />}
      />
      <KakiCetak />
    </main>
  );
}
