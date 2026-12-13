"use client";

import { useActionState } from "react";
import { Pesan } from "@/components/ui/pesan";
import { TombolKirim } from "@/components/ui/tombol-kirim";
import { kelasMasukan } from "@/components/ui/gaya";
import { ALASAN_LAPORAN, LABEL_ALASAN_LAPORAN } from "@/lib/admin/laporan";
import { laporkanProfil, type HasilLaporan } from "@/server/verifikasi/actions";

// Tombol kecil di bawah profil untuk melaporkan data yang tidak sesuai.
// Terbuka seperti laci agar tidak memakan tempat dan tidak perlu JavaScript tambahan.
// `terbuka`: laci langsung terbuka, misalnya saat datang dari tautan "Laporkan" di hasil pencarian.
export function TombolLapor({ terlaporId, nama, terbuka = false }: { terlaporId: string; nama: string; terbuka?: boolean }) {
  const [hasil, aksi] = useActionState<HasilLaporan, FormData>(laporkanProfil, {});

  if (hasil.berhasil) {
    return (
      <Pesan jenis="sukses">
        Terima kasih, laporanmu dikirim ke admin. {nama} tidak diberi tahu siapa yang melapor.
      </Pesan>
    );
  }

  return (
    <details id="lapor" open={terbuka || !!hasil.pesan} className="group scroll-mt-4 rounded-2xl bg-white shadow-halus">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-center px-4 text-sm font-semibold text-redup hover:text-bahaya">
        Ada data yang tidak sesuai? Laporkan
      </summary>
      <form action={aksi} className="grid grid-cols-1 gap-3 border-t border-garis p-4">
        <input type="hidden" name="terlapor" value={terlaporId} />
        {hasil.pesan && <Pesan jenis="galat">{hasil.pesan}</Pesan>}
        <fieldset className="grid gap-1">
          <legend className="mb-1 text-sm font-semibold">Apa masalahnya?</legend>
          {ALASAN_LAPORAN.map((a) => (
            <label key={a} className="flex min-h-11 items-center gap-3 text-sm">
              <input type="radio" name="alasan" value={a} required defaultChecked={hasil.nilai?.alasan === a} className="size-5 accent-aksen" />
              {LABEL_ALASAN_LAPORAN[a]}
            </label>
          ))}
        </fieldset>
        <label className="grid gap-1.5 text-sm font-semibold">
          Ceritakan singkat (wajib untuk Lainnya)
          <textarea
            name="catatan"
            rows={3}
            maxLength={500}
            defaultValue={hasil.nilai?.catatan}
            className={kelasMasukan + " py-2.5"}
            placeholder="Contoh: Saya datang 3 Des, tokonya sudah tutup dan papan namanya dicopot."
          />
        </label>
        <TombolKirim varian="garis" teksProses="Mengirim…">
          Kirim laporan
        </TombolKirim>
      </form>
    </details>
  );
}
