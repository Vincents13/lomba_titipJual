import Link from "next/link";
import { tautanDetailToko } from "./hasil-cari";
import { kelasTombol } from "@/components/ui/gaya";
import { cocokKomisi } from "@/lib/titip/aturan";
import { teksJarak } from "@/lib/katalog/filter";
import { LABEL_JENIS_TOKO, LABEL_KATEGORI_PRODUK } from "@/lib/profil/pilihan";
import type { TokoKatalog } from "@/server/alur/jelajah";

type Produk = { kategori: string; satuan: string; harga_jual: number; harga_setor_standar: number; modal: number | null };

export function BandingkanToko({ toko, produk, kueri }: { toko: TokoKatalog[]; produk: Produk | null; kueri: string }) {
  const baris: { label: string; nilai: (t: TokoKatalog) => string }[] = [
    { label: "Jenis", nilai: (t) => LABEL_JENIS_TOKO[t.jenis] },
    { label: "Jarak", nilai: (t) => (t.jarakKm === null ? "-" : teksJarak(t.jarakKm)) },
    { label: "Komisi minimal", nilai: (t) => `${t.komisi_persen ?? 0}%` },
    { label: "Harga produkmu", nilai: (t) => { const k = produk ? cocokKomisi(produk.harga_jual, produk.harga_setor_standar, t.komisi_persen) : null; return k ? (k.cocok ? "Cocok" : `Belum cocok (memberi ${k.beri}%)`) : "-"; } },
    { label: "Barang laku", nilai: (t) => (t.nilai?.cukup ? `${t.nilai.persenLaku}%` : "Belum cukup data") },
    { label: "Bayar tepat waktu", nilai: (t) => (t.nilai?.cukup ? `${t.nilai.persenTepat}%` : "-") },
    { label: "Kategori dicari", nilai: (t) => t.kategori_diterima.map((k) => LABEL_KATEGORI_PRODUK[k]).join(", ") || "Semua" },
    { label: "Terverifikasi", nilai: (t) => (t.terverifikasi_pada ? "Ya" : "Belum") },
    { label: "Status", nilai: (t) => (t.menerima_titipan ? "Menerima titipan" : "Tidak menerima") },
  ];
  return (
    <section className="min-w-0 rounded-2xl bg-white p-4" aria-labelledby="judul-perbandingan">
      <h2 id="judul-perbandingan" className="text-lg font-bold">Perbandingan toko</h2>
      <p className="mt-1 mb-3 text-sm text-redup">Harga jual dan harga setor produkmu sama di semua toko. Toko yang komisinya lebih tinggi dari yang diberikan produkmu belum bisa dititipi.</p>
      <div className="max-w-full overflow-x-auto" tabIndex={0} role="region" aria-label="Tabel perbandingan toko yang dapat digeser">
        <table className="w-full min-w-max border-collapse text-left text-sm">
          <thead><tr className="border-b-2 border-tinta"><th scope="col" className="sticky left-0 bg-white py-2 pr-3">Aspek</th>{toko.map((t) => <th scope="col" key={t.id} className="px-3 py-2"><div className="w-40 whitespace-normal">{t.nama}</div></th>)}</tr></thead>
          <tbody>
            {baris.map((b) => (
              <tr key={b.label} className="border-b border-dashed border-garis align-top">
                <th scope="row" className="sticky left-0 bg-white py-2 pr-3 font-normal text-redup">{b.label}</th>
                {toko.map((t) => <td key={t.id} className="px-3 py-2 font-semibold tabular-nums"><div className="w-40 whitespace-normal">{b.nilai(t)}</div></td>)}
              </tr>
            ))}
            <tr><th scope="row" className="sticky left-0 bg-white py-3 pr-3" /><td colSpan={toko.length} className="py-3">
              <div className="flex gap-2">{toko.map((t) => <Link key={t.id} href={tautanDetailToko(t.id, kueri)} className={kelasTombol("garis", false, "min-h-10 w-40 px-3 text-sm")}>Lihat {t.nama}</Link>)}</div>
            </td></tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
