"use client";

import { useActionState } from "react";
import { simpanAturanToko } from "@/server/toko/actions";
import { KATEGORI_PRODUK, LABEL_KATEGORI_PRODUK, JADWAL_SETOR, LABEL_JADWAL_SETOR, KAPASITAS_RAK, LABEL_KAPASITAS_RAK } from "@/lib/profil/pilihan";
import { kelasMasukan } from "@/components/ui/gaya";
import { TombolKirim } from "@/components/ui/tombol-kirim";

type Aturan = {
  menerima_titipan: boolean; kategori_diterima: string[]; komisi_persen: number | null;
  jadwal_setor: string | null; kapasitas_rak: string | null; jam_buka: string | null;
  aturan_retur: string | null; tipe_pengunjung: string[];
};

export function FormAturanToko({ toko }: { toko: Aturan }) {
  const [status, aksi, pending] = useActionState(simpanAturanToko, {});
  return (
    <form action={aksi} className="space-y-5 rounded-2xl bg-white p-5 shadow-halus">
      <fieldset disabled={pending} className="space-y-5">
        <legend className="mb-3 text-lg font-bold">Aturan titipan</legend>
        <label className="flex min-h-12 items-center gap-3 rounded-xl bg-aksen-lembut p-3 font-semibold">
          <input type="checkbox" name="menerima" defaultChecked={toko.menerima_titipan} className="size-5 accent-aksen" /> Menerima titipan baru
        </label>
        <p className="text-sm text-redup">Jika dinonaktifkan, toko tidak muncul dalam pencarian toko yang menerima titipan. Titipan lama tidak dihapus.</p>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Kategori yang diterima</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {KATEGORI_PRODUK.map(k => <label key={k} className="flex min-h-11 items-center gap-2 rounded-lg border border-garis px-3 text-sm"><input type="checkbox" name="kategori" value={k} defaultChecked={toko.kategori_diterima.includes(k)} className="size-4 accent-aksen" />{LABEL_KATEGORI_PRODUK[k]}</label>)}
          </div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-sm font-medium">Komisi acuan (%)<input className={kelasMasukan} name="komisi" type="number" min={0} max={90} step={1} defaultValue={toko.komisi_persen ?? ""} /></label>
          <label className="space-y-1 text-sm font-medium">Jadwal setor<select className={kelasMasukan} name="jadwal" defaultValue={toko.jadwal_setor ?? ""}><option value="">Belum diisi</option>{JADWAL_SETOR.map(v => <option key={v} value={v}>{LABEL_JADWAL_SETOR[v]}</option>)}</select></label>
          <label className="space-y-1 text-sm font-medium">Kapasitas rak<select className={kelasMasukan} name="kapasitas" defaultValue={toko.kapasitas_rak ?? ""}><option value="">Belum diisi</option>{KAPASITAS_RAK.map(v => <option key={v} value={v}>{LABEL_KAPASITAS_RAK[v]}</option>)}</select></label>
          <label className="space-y-1 text-sm font-medium">Jam buka<input className={kelasMasukan} name="jam" maxLength={120} defaultValue={toko.jam_buka ?? ""} placeholder="08.00–17.00" /></label>
        </div>
        <label className="block space-y-1 text-sm font-medium">Tipe pengunjung (pisahkan dengan koma)<input className={kelasMasukan} name="pengunjung" maxLength={1000} defaultValue={toko.tipe_pengunjung.join(", ")} placeholder="Mahasiswa, Karyawan" /></label>
        <label className="block space-y-1 text-sm font-medium">Aturan retur<textarea className={`${kelasMasukan} py-3`} rows={3} name="retur" maxLength={1000} defaultValue={toko.aturan_retur ?? ""} /></label>
        <p className="text-sm text-redup">Komisi dan aturan ini hanya acuan untuk kerja sama baru; kontrak yang sudah disepakati tidak diubah.</p>
      </fieldset>
      {status.pesan && <p role="status" className={status.berhasil ? "text-sm text-aksen-tua" : "text-sm text-red-700"}>{status.pesan}</p>}
      <TombolKirim>Simpan aturan toko</TombolKirim>
    </form>
  );
}
