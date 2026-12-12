import type { Metadata } from "next";
import Link from "next/link";
import { AksiNotaTautan } from "@/components/nota/aksi-nota-tautan";
import type { ProdukSelisih } from "@/components/nota/panel-konfirmasi";
import { StrukNota } from "@/components/nota/struk-nota";
import { kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { KeadaanKosong } from "@/components/ui/keadaan-kosong";
import { Logo } from "@/components/ui/logo";
import { Pesan } from "@/components/ui/pesan";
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
    title: nota ? `Nota ${nota.nomor} · TitipJual` : "Tautan tidak berlaku · TitipJual",
    robots: { index: false, follow: false },
  };
}

// Sisa versi UMKM dan total dititip per produk untuk lembar "Ada yang tidak sesuai".
function produkSelisih(nota: NotaTautan): ProdukSelisih[] {
  const per = new Map<string, ProdukSelisih>();
  for (const b of nota.baris) {
    const ada = per.get(b.nama);
    if (ada) {
      ada.dititip += b.dititip;
      ada.sisaUmkm += b.sisa;
    } else {
      per.set(b.nama, { kunci: b.nama, nama: b.nama, satuan: b.satuan, dititip: b.dititip, sisaUmkm: b.sisa });
    }
  }
  return [...per.values()].sort((x, y) => x.nama.localeCompare(y.nama, "id"));
}

// Halaman nota lewat tautan WA, tanpa login. Satu kolom selebar 560px, juga di laptop.
export default async function HalamanNotaTautan({ params, searchParams }: Props) {
  const [{ token }, { berhasil }] = await Promise.all([params, searchParams]);
  const nota = await lihatTautan(token);

  return (
    <div data-peran="toko" className="min-h-dvh bg-krem">
      <main className="mx-auto grid w-full max-w-[560px] gap-4 px-4 pt-5 pb-10">
        <Logo />
        {!nota ? (
          <KeadaanKosong
            ikon="nota"
            judul="Tautan tidak berlaku"
            deskripsi="Minta tautan baru ke UMKM yang mengirim nota ini."
          />
        ) : (
          <>
            <header>
              <p className="text-[13px] font-bold text-aksen-tua">Dari {nota.namaUmkm}</p>
              <h1 className="mt-0.5 text-2xl leading-8 font-bold tracking-[-0.3px]">
                {nota.status === "menunggu_konfirmasi" ? "Konfirmasi hitung sisa" : "Nota setoran"}
              </h1>
            </header>

            {typeof berhasil === "string" && PESAN_BERHASIL[berhasil] && (
              <Pesan jenis="sukses">{PESAN_BERHASIL[berhasil]}</Pesan>
            )}

            <StrukNota nota={nota} peran="toko" />

            {nota.tokoTerdaftar ? (
              <div className="grid gap-3">
                <Pesan jenis="info">Nota ini untuk {nota.namaToko}, yang punya akun TitipJual.</Pesan>
                <Link href="/masuk?lanjut=/toko/setoran" className={kelasTombol("utama", true)}>
                  <Ikon nama="akun" />
                  Masuk untuk menanggapi
                </Link>
              </div>
            ) : (
              <div className="grid gap-3">
                <AksiNotaTautan
                  token={token}
                  nomor={nota.nomor}
                  total={nota.total}
                  versi={nota.versi}
                  status={nota.status}
                  statusTampil={nota.statusTampil}
                  produk={produkSelisih(nota)}
                />
                {/* TODO P7c: tawaran klaim profil untuk toko mandiri yang belum diklaim (nota.sudahDiklaim false). */}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
