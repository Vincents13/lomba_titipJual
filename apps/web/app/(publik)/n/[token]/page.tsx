import type { Metadata } from "next";
import Link from "next/link";
import { AksiNotaTautan } from "@/components/nota/aksi-nota-tautan";
import type { ProdukSelisih } from "@/components/nota/panel-konfirmasi";
import { StrukNota } from "@/components/nota/struk-nota";
import { KakiCetak, KopCetak, TombolCetak } from "@/components/nota/tombol-cetak";
import { kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { KerangkaTautan, TautanTidakBerlaku } from "@/components/nota/kerangka-tautan";
import { Kartu } from "@/components/ui/kartu";
import { Pesan } from "@/components/ui/pesan";
import { PesanSekali } from "@/components/ui/pesan-sekali";
import { lihatTautan, type NotaTautan } from "@/server/tautan/queries";

type Props = {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ berhasil?: string | string[] }>;
};

const PESAN_BERHASIL: Record<string, string> = {
  konfirmasi: "Nota dikonfirmasi. Terima kasih.",
  sanggah: "Selisih terkirim ke UMKM.",
  bayar: "Pembayaran ditandai.",
};

// Tautan tidak boleh diindeks mesin pencari; Referrer-Policy (next.config.ts) mencegah URL
// bertoken terkirim ke situs lain.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params;
  const nota = await lihatTautan(token);
  return {
    // Judul dokumen menjadi nama file bawaan saat disimpan sebagai PDF.
    title: nota ? `Nota ${nota.nomor} · ${nota.namaToko} · TitipJual` : "Tautan tidak berlaku · TitipJual",
    robots: { index: false, follow: false },
  };
}

// Jumlah kembali versi UMKM dan total dititip per produk untuk lembar "Ada yang tidak sesuai".
function produkSelisih(nota: NotaTautan): ProdukSelisih[] {
  const per = new Map<string, ProdukSelisih>();
  for (const b of nota.baris) {
    const ada = per.get(b.nama);
    if (ada) {
      ada.dititip += b.dititip;
      ada.sisaUmkm += b.dititip - b.terjual;
    } else {
      per.set(b.nama, { kunci: b.nama, nama: b.nama, satuan: b.satuan, dititip: b.dititip, sisaUmkm: b.dititip - b.terjual });
    }
  }
  return [...per.values()].sort((x, y) => x.nama.localeCompare(y.nama, "id"));
}

// Halaman nota lewat tautan WA, tanpa login. Satu kolom selebar 560px, juga di laptop.
export default async function HalamanNotaTautan({ params, searchParams }: Props) {
  const [{ token }, { berhasil }] = await Promise.all([params, searchParams]);
  const nota = await lihatTautan(token);

  return (
    <KerangkaTautan>
      {!nota ? (
        <TautanTidakBerlaku />
      ) : (
        <>
          <KopCetak />
          <header className="print:hidden">
            <p className="text-[13px] font-bold text-aksen-tua">Dari {nota.namaUmkm}</p>
            <h1 className="mt-0.5 text-2xl leading-8 font-bold tracking-[-0.3px]">
              {nota.status === "menunggu_konfirmasi" ? "Konfirmasi kunjungan" : "Detail kunjungan"}
            </h1>
          </header>

          {typeof berhasil === "string" && PESAN_BERHASIL[berhasil] && (
            <PesanSekali hapus={["berhasil"]}>{PESAN_BERHASIL[berhasil]}</PesanSekali>
          )}

          <StrukNota nota={nota} peran="toko" />
          <TombolCetak />

          {nota.tokoTerdaftar ? (
            <div className="grid gap-3 print:hidden">
              <Pesan jenis="info">Nota ini untuk {nota.namaToko}, yang punya akun TitipJual.</Pesan>
              <Link href="/masuk?lanjut=/toko/tagihan" className={kelasTombol("utama", true)}>
                <Ikon nama="akun" />
                Masuk untuk menanggapi
              </Link>
            </div>
          ) : (
            <div className="grid gap-3 print:hidden">
              <AksiNotaTautan
                token={token}
                nomor={nota.nomor}
                total={nota.total}
                versi={nota.versi}
                status={nota.status}
                statusTampil={nota.statusTampil}
                produk={produkSelisih(nota)}
              />
              {!nota.sudahDiklaim && (
                <Kartu className="grid gap-1.5 lg:p-5">
                  <h2 className="text-base font-bold">Punya toko sendiri?</h2>
                  <p className="text-sm text-redup">
                    Klaim profil {nota.namaToko} di TitipJual untuk menerima titipan dari UMKM lain.
                  </p>
                  <Link
                    href={`/n/${token}/klaim`}
                    className={kelasTombol("teks", false, "justify-self-start")}
                  >
                    Klaim profil
                    <Ikon nama="panahKanan" ukuran={18} />
                  </Link>
                </Kartu>
              )}
            </div>
          )}
          <KakiCetak />
        </>
      )}
    </KerangkaTautan>
  );
}
