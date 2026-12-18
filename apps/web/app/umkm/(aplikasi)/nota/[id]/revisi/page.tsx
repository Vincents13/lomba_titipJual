import Link from "next/link";
import { notFound } from "next/navigation";
import { Halaman, JudulHalaman } from "@/components/alur/bersama";
import { FormKunjungan } from "@/components/alur/form-kunjungan";
import { KeadaanKosong } from "@/components/ui/keadaan-kosong";
import { Pesan } from "@/components/ui/pesan";
import { kelasTombol } from "@/components/ui/gaya";
import { adalahUuid } from "@/lib/kemitraan/skema";
import { ambilFormRevisi } from "@/server/nota/queries";
import { hariIniWib } from "@/server/alur/umum";
import type { ProdukRak } from "@/server/alur/titip";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Revisi hitungan · TitipJual" };

// Revisi kunjungan (SERAH-TERIMA alur G): toko menulis "ada yang tidak sesuai", UMKM memperbaiki
// jumlah masih di rak dan dibawa pulang, lalu toko mengonfirmasi lagi.
export default async function RevisiKunjungan({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!adalahUuid(id)) notFound();
  const f = await ambilFormRevisi(id);
  if (!f) notFound();
  if (f === "tidak_bisa") {
    return (
      <Halaman sempit>
        <JudulHalaman judul="Revisi kunjungan" kembali={{ href: `/umkm/nota/${id}`, label: "Kunjungan" }} />
        <KeadaanKosong ikon="centang" judul="Kunjungan sudah dikonfirmasi" deskripsi="Angka yang sudah dikonfirmasi toko tidak bisa diubah."
          aksi={<Link href={`/umkm/nota/${id}`} className={kelasTombol("garis")}>Kembali</Link>} />
      </Halaman>
    );
  }
  const rak: ProdukRak[] = f.produk.map((p) => {
    const item = [...p.item].sort((a, b) => a.diantarPada.localeCompare(b.diantarPada) || a.id.localeCompare(b.id));
    return {
      produkId: p.id, nama: p.nama, satuan: p.satuan, ambil: "", habis: 0, tertunda: null,
      diantar: item.reduce((s, i) => s + i.sisaAwal, 0),
      item: item.map((i) => ({ id: i.id, sisa: i.sisaAwal, hargaSetor: i.hargaSetor, diantarPada: i.diantarPada, ambil: "" })),
    };
  });
  const awal = Object.fromEntries(Object.entries(f.isian).map(([pid, v]) => [pid, { hitung: true, tetap: v.sisa, kembali: v.retur + v.ditarik }]));
  return (
    <Halaman>
      <JudulHalaman judul={`Revisi kunjungan ${f.namaToko}`} sub={`${f.nomor} · versi ${f.versi}`} kembali={{ href: `/umkm/nota/${id}`, label: "Kunjungan" }} />
      {f.alasanSanggah && <Pesan jenis="info">Kata toko: {f.alasanSanggah}</Pesan>}
      <FormKunjungan
        kemitraanId=""
        namaToko={f.namaToko}
        mandiri={false}
        rak={rak}
        isiUlang={[]}
        syarat={{ komisi: 0, lamaTitip: null, hariBuka: null, jadwalBayar: "tiap_kunjungan", hariBayar: null }}
        hariIni={hariIniWib()}
        awal={awal}
        revisi={{ notaId: f.id, versi: f.versi, totalLama: f.total }}
      />
    </Halaman>
  );
}
