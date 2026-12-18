"use client";

import { useActionState } from "react";
import { Pesan } from "@/components/ui/pesan";
import { TombolKirim } from "@/components/ui/tombol-kirim";
import { gabung, kelasMasukan } from "@/components/ui/gaya";
import { teksNilai, type DefinisiPengaturan } from "@/lib/admin/pengaturan";
import {
  cabutVerifikasi,
  putuskanVerifikasi,
  tanganiLaporan,
  ubahPengaturan,
  type HasilAksiAdmin,
} from "@/server/admin/actions";

const kelasArea = kelasMasukan + " py-2.5";

// Setujui langsung, atau buka laci Tolak untuk menulis alasan.
export function FormKeputusanVerifikasi({ id }: { id: string }) {
  const [hasil, aksi] = useActionState<HasilAksiAdmin, FormData>(putuskanVerifikasi, {});
  if (hasil.berhasil) return <Pesan jenis="sukses">{hasil.berhasil}</Pesan>;
  return (
    <form action={aksi} className="grid grid-cols-1 content-start gap-3">
      <input type="hidden" name="id" value={id} />
      {hasil.pesan && <Pesan jenis="galat">{hasil.pesan}</Pesan>}
      <TombolKirim name="keputusan" value="setuju" ikon="centang" teksProses="Menyimpan…">
        Setujui, beri lencana
      </TombolKirim>
      <details className="rounded-xl border border-garis">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-center text-sm font-bold text-bahaya">
          Tolak
        </summary>
        <div className="grid gap-2 border-t border-garis p-3">
          <label className="grid gap-1.5 text-sm font-semibold">
            Alasan untuk pengguna
            <textarea
              name="alasan"
              rows={2}
              maxLength={500}
              className={kelasArea}
              placeholder="Contoh: Foto KTP buram, nama tidak terbaca."
            />
          </label>
          <TombolKirim name="keputusan" value="tolak" varian="garis" teksProses="Menyimpan…">
            Kirim penolakan
          </TombolKirim>
        </div>
      </details>
    </form>
  );
}

export function FormCabutVerifikasi({ penggunaId }: { penggunaId: string }) {
  const [hasil, aksi] = useActionState<HasilAksiAdmin, FormData>(cabutVerifikasi, {});
  if (hasil.berhasil) return <Pesan jenis="sukses">{hasil.berhasil}</Pesan>;
  return (
    <details>
      <summary className="min-h-11 cursor-pointer list-none py-2 text-sm font-semibold text-bahaya">Cabut lencana</summary>
      <form action={aksi} className="grid gap-2 pt-1">
        <input type="hidden" name="penggunaId" value={penggunaId} />
        {hasil.pesan && <Pesan jenis="galat">{hasil.pesan}</Pesan>}
        <textarea name="alasan" rows={2} maxLength={500} className={kelasArea} aria-label="Alasan pencabutan" placeholder="Alasan, dikirim ke pengguna" />
        <TombolKirim varian="garis" teksProses="Menyimpan…">
          Cabut
        </TombolKirim>
      </form>
    </details>
  );
}

export function FormTanganiLaporan({ id }: { id: string }) {
  const [hasil, aksi] = useActionState<HasilAksiAdmin, FormData>(tanganiLaporan, {});
  if (hasil.berhasil) return <Pesan jenis="sukses">{hasil.berhasil}</Pesan>;
  return (
    <form action={aksi} className="grid grid-cols-1 content-start gap-2">
      <input type="hidden" name="id" value={id} />
      {hasil.pesan && <Pesan jenis="galat">{hasil.pesan}</Pesan>}
      <label className="grid gap-1.5 text-sm font-semibold">
        Catatan untuk pelapor (opsional)
        <textarea name="catatan" rows={2} maxLength={500} className={kelasArea} placeholder="Contoh: Sudah kami hubungi lewat WA, alamat diperbarui." />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <TombolKirim name="status" value="ditindaklanjuti" teksProses="…">
          Tindak lanjut
        </TombolKirim>
        <TombolKirim name="status" value="diabaikan" varian="garis" teksProses="…">
          Abaikan
        </TombolKirim>
      </div>
    </form>
  );
}

export function FormPengaturan({ def, nilai }: { def: DefinisiPengaturan; nilai: unknown }) {
  const [hasil, aksi] = useActionState<HasilAksiAdmin, FormData>(ubahPengaturan, {});
  const id = `atur-${def.kunci}`;
  const dipilih = new Set(Array.isArray(nilai) ? nilai.map(String) : []);

  return (
    <form action={aksi} className="grid grid-cols-1 content-start gap-2">
      <input type="hidden" name="kunci" value={def.kunci} />
      {def.jenis === "pilihan" ? (
        <fieldset className="grid gap-1">
          <legend className="text-sm font-semibold">{def.judul}</legend>
          {def.pilihan.map(([kunci, label]) => (
            <label key={kunci} className="flex min-h-11 items-center gap-3 text-sm">
              <input type="checkbox" name="nilai" value={kunci} defaultChecked={dipilih.has(kunci)} className="size-5 accent-aksen" />
              {label}
            </label>
          ))}
        </fieldset>
      ) : (
        <label htmlFor={id} className="text-sm font-semibold">
          {def.judul}
        </label>
      )}
      <div className={gabung("flex gap-2", def.jenis === "teks" ? "flex-col" : "items-center")}>
        {def.jenis === "angka" && (
          <>
            {/* kelasMasukan memakai w-full, jadi lebar dibatasi pembungkus. */}
            <div className={def.satuan === "rupiah" ? "w-40 shrink-0" : "w-24 shrink-0"}>
              <input
                id={id}
                name="nilai"
                inputMode="numeric"
                defaultValue={teksNilai(def, nilai)}
                className={kelasMasukan}
              />
            </div>
            <span className="min-w-0 flex-1 text-sm text-redup">{def.satuan}</span>
          </>
        )}
        {def.jenis === "daftarHari" && (
          <div className="min-w-0 flex-1">
            <input
              id={id}
              name="nilai"
              inputMode="numeric"
              defaultValue={teksNilai(def, nilai)}
              className={kelasMasukan}
              placeholder="3, 6"
            />
          </div>
        )}
        {def.jenis === "teks" && (
          <textarea id={id} name="nilai" rows={3} maxLength={1000} defaultValue={teksNilai(def, nilai)} className={kelasArea} />
        )}
        {def.jenis === "pilihan" && <span className="flex-1" />}
        <div className={def.jenis === "teks" ? "" : "w-28 shrink-0"}>
          <TombolKirim varian="garis" teksProses="…">
            Simpan
          </TombolKirim>
        </div>
      </div>
      {hasil.pesan && <p role="alert" className="text-[13px] font-medium text-bahaya">{hasil.pesan}</p>}
      {hasil.berhasil && <p role="status" className="text-[13px] font-medium text-sukses">{hasil.berhasil}</p>}
    </form>
  );
}
