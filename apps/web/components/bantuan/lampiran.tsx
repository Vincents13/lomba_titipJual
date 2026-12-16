"use client";

import { useRef, useState } from "react";
import { Ikon } from "@/components/ui/ikon";
import { perkecil } from "@/components/ui/pilih-foto";
import { buatKlienBrowser } from "@/lib/supabase/browser";

const MAKS_GAMBAR = 5 * 1024 * 1024;
const MAKS_VIDEO = 20 * 1024 * 1024;
const JENIS_VIDEO = ["video/mp4", "video/webm", "video/quicktime"];
const JENIS_GAMBAR = ["image/jpeg", "image/png", "image/webp"];

export type Lampiran = { path: string; jenis: "gambar" | "video"; nama: string; pratinjau: string };

// Tombol lampirkan foto/video di kotak tulis chat CS. Berkas diunggah langsung dari browser ke
// bucket lampiran-bantuan (folder id pengguna, dijaga RLS storage), lalu jalurnya ikut terkirim
// bersama pesan lewat input tersembunyi. Video tidak melewati server aplikasi, jadi tidak terkena
// batas ukuran Server Action.
export function PilihLampiran({ lampiran, onUbah, onGalat: setGalat, nonaktif }: {
  lampiran: Lampiran | null;
  onUbah: (l: Lampiran | null) => void;
  onGalat: (pesan: string | null) => void;
  nonaktif?: boolean;
}) {
  const masukan = useRef<HTMLInputElement>(null);
  const [sibuk, setSibuk] = useState(false);

  async function pilih(e: React.ChangeEvent<HTMLInputElement>) {
    const asli = e.currentTarget.files?.[0];
    e.currentTarget.value = "";
    if (!asli) return;
    setGalat(null);
    const video = JENIS_VIDEO.includes(asli.type);
    if (!video && !JENIS_GAMBAR.includes(asli.type)) {
      setGalat("Pilih foto JPG, PNG, WEBP, atau video MP4/WEBM/MOV.");
      return;
    }
    const berkas = video ? asli : await perkecil(asli);
    if (berkas.size > (video ? MAKS_VIDEO : MAKS_GAMBAR)) {
      setGalat(video ? "Video paling besar 20 MB. Potong videonya dulu." : "Foto paling besar 5 MB.");
      return;
    }
    setSibuk(true);
    try {
      const db = buatKlienBrowser();
      const { data: u } = await db.auth.getUser();
      if (!u.user) throw new Error("belum masuk");
      const ext = berkas.type === "video/quicktime" ? "mov" : berkas.type.split("/")[1].replace("jpeg", "jpg");
      const path = `${u.user.id}/${crypto.randomUUID()}.${ext}`;
      const { error } = await db.storage.from("lampiran-bantuan").upload(path, berkas, { contentType: berkas.type, upsert: false });
      if (error) throw error;
      onUbah({ path, jenis: video ? "video" : "gambar", nama: asli.name, pratinjau: URL.createObjectURL(berkas) });
    } catch {
      setGalat("Lampiran gagal diunggah. Periksa koneksi, lalu coba lagi.");
    } finally {
      setSibuk(false);
    }
  }

  return (
    <>
      {lampiran && (
        <>
          <input type="hidden" name="lampiranPath" value={lampiran.path} />
          <input type="hidden" name="lampiranJenis" value={lampiran.jenis} />
        </>
      )}
      <input ref={masukan} type="file" accept={[...JENIS_GAMBAR, ...JENIS_VIDEO].join(",")} className="hidden" onChange={pilih} />
      <button type="button" onClick={() => masukan.current?.click()} disabled={nonaktif || sibuk || !!lampiran}
        aria-label="Lampirkan foto atau video" title="Lampirkan foto atau video"
        className="grid size-12 shrink-0 place-items-center rounded-full text-redup hover:bg-krem disabled:opacity-50">
        <Ikon nama={sibuk ? "putar" : "kamera"} className={sibuk ? "animate-spin" : ""} />
      </button>
    </>
  );
}

// Pratinjau lampiran yang siap dikirim, dengan tombol hapus.
export function PratinjauLampiran({ lampiran, onHapus }: { lampiran: Lampiran; onHapus: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-krem p-2">
      {lampiran.jenis === "gambar" ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={lampiran.pratinjau} alt="" className="size-14 rounded-lg object-cover" />
      ) : (
        <video src={lampiran.pratinjau} className="size-14 rounded-lg bg-tinta object-cover" muted />
      )}
      <span className="min-w-0 flex-1 truncate text-sm">{lampiran.nama}</span>
      <button type="button" onClick={onHapus} aria-label="Hapus lampiran" className="grid size-10 place-items-center rounded-full text-bahaya hover:bg-white">
        <Ikon nama="silang" ukuran={18} />
      </button>
    </div>
  );
}

// Lampiran di dalam gelembung chat. URL bertanda tangan (berlaku 1 jam) dibuat server.
export function IsiLampiran({ url, jenis }: { url: string; jenis: "gambar" | "video" }) {
  return jenis === "gambar" ? (
    <a href={url} target="_blank" rel="noopener" className="block overflow-hidden rounded-xl bg-tinta/5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="Foto lampiran" loading="lazy" className="max-h-72 w-full object-contain" />
    </a>
  ) : (
    <video src={url} controls preload="metadata" className="max-h-72 w-full rounded-xl bg-tinta" />
  );
}
