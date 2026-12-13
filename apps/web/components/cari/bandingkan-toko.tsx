import Link from "next/link";
import { LABEL_JENIS_TOKO, LABEL_JADWAL_SETOR, LABEL_KAPASITAS_RAK, LABEL_KATEGORI_PRODUK } from "@/lib/profil/pilihan";
import { teksReputasi } from "@/lib/reputasi/format";
import { kelasTombol } from "@/components/ui/gaya";
import type { TokoCari } from "@/server/cari/queries";

type Props = {
  toko: TokoCari[];
  produk: { id: string; kategori: string };
  radius: number;
};

export function BandingkanToko({ toko, produk, radius }: Props) {
  const baris: { label: string; nilai: (t: TokoCari) => string }[] = [
    { label: "Jenis toko", nilai: t => LABEL_JENIS_TOKO[t.jenis] },
    { label: "Jarak", nilai: t => `${(t.jarak_m / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} km` },
    { label: "Reputasi", nilai: t => teksReputasi(t.reputasi, "toko") },
    { label: "Jadwal setor", nilai: t => t.jadwal_setor ? LABEL_JADWAL_SETOR[t.jadwal_setor] : "Belum diisi" },
    { label: "Kapasitas rak", nilai: t => t.kapasitas_rak ? LABEL_KAPASITAS_RAK[t.kapasitas_rak] : "Belum diisi" },
    { label: "Komisi acuan", nilai: t => t.komisi_persen == null ? "Belum diisi" : `${t.komisi_persen}%` },
    { label: "Kategori diterima", nilai: t => t.kategori_diterima.map(k => LABEL_KATEGORI_PRODUK[k]).join(", ") || "Belum diisi" },
    { label: "Kecocokan produk", nilai: t => t.kategori_diterima.some(k => k === produk.kategori) ? "Kategori sesuai" : "Periksa kecocokan" },
    { label: "Pengunjung", nilai: t => t.tipe_pengunjung.map(v => v.replaceAll("_", " ")).join(", ") || "Belum diisi" },
    { label: "Aturan retur", nilai: t => t.aturan_retur || "Belum diisi" },
    { label: "Status", nilai: t => t.menerima_titipan ? "Menerima titipan" : "Tidak menerima titipan" },
  ];
  return (
    <section className="min-w-0 rounded-2xl bg-white p-4 shadow-halus" aria-labelledby="judul-perbandingan">
      <h2 id="judul-perbandingan" className="text-lg font-bold">Perbandingan toko</h2>
      <p className="my-2 text-sm text-redup">Geser tabel ke samping jika diperlukan. Jarak merupakan garis lurus. Komisi hanya acuan, harga final mengikuti kesepakatan kontrak.</p>
      <div className="max-w-full overflow-x-auto rounded-lg border border-garis" tabIndex={0} role="region" aria-label="Tabel perbandingan toko yang dapat digeser">
        <table className="w-full min-w-max border-collapse text-left text-sm">
          <thead className="bg-krem"><tr><th scope="col" className="sticky left-0 z-10 w-28 bg-krem p-3">Aspek</th>{toko.map(t => <th scope="col" key={t.id} className="p-3"><div className="w-44 whitespace-normal break-words">{t.nama}</div></th>)}</tr></thead>
          <tbody>
            {baris.map(b => <tr key={b.label} className="border-t border-garis align-top"><th scope="row" className="sticky left-0 z-10 bg-white p-3 font-semibold">{b.label}</th>{toko.map(t => <td key={t.id} className="p-3"><div className="w-44 whitespace-normal break-words">{b.nilai(t)}</div></td>)}</tr>)}
            <tr className="border-t border-garis"><th scope="row" className="sticky left-0 z-10 bg-white p-3">Detail</th>{toko.map(t => <td key={t.id} className="p-3"><Link href={`/umkm/cari/${t.id}?produk=${produk.id}&radius=${radius}`} className={kelasTombol("garis", true)} aria-label={`Lihat detail ${t.nama}`}>Lihat detail</Link></td>)}</tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
