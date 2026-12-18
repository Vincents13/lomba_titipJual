import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { FormKunjungan } from "@/components/alur/form-kunjungan";
import { FormTitip } from "@/components/alur/form-titip";
import { Halaman, JudulHalaman } from "@/components/alur/bersama";
import { KeadaanKosong } from "@/components/ui/keadaan-kosong";
import { kelasTombol } from "@/components/ui/gaya";
import { adalahUuid } from "@/lib/kemitraan/skema";
import { asalMitra, bacaAsal, denganAsal, tautanAsal } from "@/lib/navigasi/asal";
import { ambilFormKunjungan } from "@/server/alur/titip";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Catat kunjungan · TitipJual" };

// Kunjungan (SERAH-TERIMA alur E, diubah 16 Des): hitung produk yang dipilih (sisa boleh tetap di rak),
// lalu isi ulang. Produk yang masih di nota belum dikonfirmasi ditampilkan terkunci.
export default async function HalamanKunjungan({
  params, searchParams,
}: {
  params: Promise<{ kemitraanId: string }>;
  searchParams: Promise<{ dari?: string }>;
}) {
  const [{ kemitraanId }, { dari }] = await Promise.all([params, searchParams]);
  const asal = bacaAsal(dari);
  if (!adalahUuid(kemitraanId)) notFound();
  const data = await ambilFormKunjungan(kemitraanId);
  const kembali = tautanAsal("umkm", asal, "beranda");

  if (data.kemitraan.status !== "aktif") {
    return (
      <Halaman sempit>
        <JudulHalaman judul={data.namaToko} kembali={kembali} />
        <KeadaanKosong ikon="jam" judul="Belum bisa kunjungan" deskripsi="Toko belum menerima titipan pertamamu."
          aksi={<Link href={kembali.href} className={kelasTombol("garis")}>Kembali</Link>} />
      </Halaman>
    );
  }

  if (data.terbuka) {
    return (
      <Halaman sempit>
        <JudulHalaman judul={`Kunjungan ${data.namaToko}`} kembali={kembali} />
        <KeadaanKosong
          ikon="jam"
          judul={data.terbuka.status === "disanggah" ? "Kunjungan terakhir perlu revisi" : "Kunjungan terakhir belum dikonfirmasi"}
          deskripsi="Semua produk di rak masih ada di kunjungan yang belum selesai. Selesaikan dulu supaya hitungan rak tetap benar."
          aksi={<Link href={denganAsal(`/umkm/nota/${data.terbuka.notaId}`, asalMitra(kemitraanId))} className={kelasTombol("utama")}>Lihat kunjungan {data.terbuka.nomor}</Link>}
        />
      </Halaman>
    );
  }

  if (data.rak.length === 0) {
    // Toko terdaftar: titipan berikutnya lewat Form titip (kirim_titipan), bukan pencatatan mandiri.
    if (!data.kemitraan.mandiri && data.kemitraan.tokoId) redirect(asal ? denganAsal(`/umkm/titip/${data.kemitraan.tokoId}`, asal) : `/umkm/titip/${data.kemitraan.tokoId}`);
    return (
      <Halaman sempit>
        <JudulHalaman judul={`Antar ke ${data.namaToko}`} sub="Rak kosong. Catat barang yang kamu titipkan hari ini." kembali={kembali} />
        <FormTitip mode="mandiri" tujuanId={kemitraanId} namaToko={data.namaToko} syarat={data.syarat} produk={data.isiUlang} hariIni={data.hariIni} />
      </Halaman>
    );
  }

  return (
    <Halaman>
      <JudulHalaman
        judul={`Kunjungan ${data.namaToko}`}
        sub={data.kemitraan.mandiri ? "Toko mandiri: kunjungan langsung tercatat tanpa konfirmasi." : "Toko akan mengonfirmasi angkanya."}
        kembali={kembali}
      />
      <FormKunjungan
        kemitraanId={kemitraanId}
        namaToko={data.namaToko}
        mandiri={data.kemitraan.mandiri}
        rak={data.rak}
        isiUlang={data.isiUlang}
        syarat={data.syarat}
        hariIni={data.hariIni}
        dari={asal ?? undefined}
      />
    </Halaman>
  );
}
