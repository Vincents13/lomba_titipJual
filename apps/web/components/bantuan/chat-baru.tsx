"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { PilihLampiran, PratinjauLampiran, type Lampiran } from "@/components/bantuan/lampiran";
import { Ikon } from "@/components/ui/ikon";
import { BALASAN_TOPIK, LABEL_TOPIK_BANTUAN, TOPIK_BANTUAN, adalahTopik, type TopikBantuan } from "@/lib/bantuan/layanan";
import { mulaiPercakapan, type HasilPesan } from "@/server/bantuan/actions";
import { namaSapaan } from "@/lib/format/sapaan";

// Chat CS yang baru dibuka: CS menyapa, pengguna memilih topik lewat balasan cepat di dalam chat,
// lalu langsung mengetik. Pesan pertama membuat percakapan baru dan membuka halamannya.
export function ChatBaru({ nama, topikAwal, buka }: { nama: string; topikAwal?: string; buka: boolean }) {
  const [hasil, kirim, sibuk] = useActionState<HasilPesan, FormData>(mulaiPercakapan, {});
  const [lampiran, setLampiran] = useState<Lampiran | null>(null);
  const [galatLampiran, setGalatLampiran] = useState<string | null>(null);
  // Riwayat pilihan topik. Pesan yang sudah tampil tidak pernah berubah: ganti topik menambah pesan baru,
  // dan topik yang dipakai adalah pilihan terakhir.
  const [riwayat, setRiwayat] = useState<TopikBantuan[]>(adalahTopik(topikAwal) ? [topikAwal] : []);
  const [memilih, setMemilih] = useState(riwayat.length === 0);
  const topik = riwayat.at(-1) ?? null;
  const form = useRef<HTMLFormElement>(null);
  const isi = useRef<HTMLTextAreaElement>(null);

  function pilih(t: TopikBantuan) {
    setRiwayat((r) => [...r, t]);
    setMemilih(false);
    requestAnimationFrame(() => isi.current?.focus());
  }

  const gelembungCs = "grid max-w-[82%] gap-1 justify-self-start rounded-2xl rounded-bl-md bg-white px-3.5 py-2.5";
  return (
    <div className="grid min-h-[60dvh] grid-rows-[1fr_auto] overflow-hidden rounded-2xl bg-white">
      <ol aria-live="polite" aria-label="Isi percakapan" className="grid content-start gap-2 overflow-y-auto bg-krem/60 p-4">
        <li className={gelembungCs}>
          <p className="text-[12px] font-bold text-hijau-tua">CS TitipJual</p>
          <p className="text-[15px] leading-relaxed">
            Halo, {namaSapaan(nama)}! Ada yang bisa kami bantu?
            {!buka && " Saat ini di luar jam layanan, pesanmu tetap kami terima dan dibalas di jam layanan berikutnya."}
          </p>
        </li>
        <li className={gelembungCs}>
          <p className="text-[15px] leading-relaxed">Pilih topiknya dulu, ya:</p>
        </li>
        {riwayat.map((t, i) => (
          <li key={i} className="grid gap-2">
            {i > 0 && (
              <p className={gelembungCs}><span className="text-[15px] leading-relaxed">Pilih topik lain:</span></p>
            )}
            <p className="grid max-w-[82%] justify-self-end rounded-2xl rounded-br-md bg-hijau px-3.5 py-2.5 text-[15px] text-white">{LABEL_TOPIK_BANTUAN[t]}</p>
            <div className={gelembungCs}>
              <p className="text-[15px] leading-relaxed">{BALASAN_TOPIK[t].pesan}</p>
              {BALASAN_TOPIK[t].artikel.length > 0 && (
                <div className="mt-1 grid gap-1 border-t border-garis pt-2">
                  <p className="text-[13px] text-redup">Mungkin jawabannya sudah ada di sini:</p>
                  {BALASAN_TOPIK[t].artikel.map((a) => (
                    <Link key={a.href} href={a.href} className="text-[14px] font-semibold text-hijau-tua underline underline-offset-2">{a.label}</Link>
                  ))}
                </div>
              )}
            </div>
          </li>
        ))}
        {memilih ? (
          <li className="grid gap-2">
            {riwayat.length > 0 && (
              <p className={gelembungCs}><span className="text-[15px] leading-relaxed">Pilih topik lain:</span></p>
            )}
            <div role="group" aria-label="Topik pertanyaan" className="flex flex-wrap gap-2">
              {TOPIK_BANTUAN.map((t) => (
                <button key={t} type="button" onClick={() => pilih(t)}
                  className="inline-flex min-h-11 items-center rounded-full border border-hijau/40 bg-white px-3.5 text-sm font-semibold text-hijau-tua hover:bg-hijau-lembut">
                  {LABEL_TOPIK_BANTUAN[t]}
                </button>
              ))}
            </div>
            {riwayat.length > 0 && (
              <button type="button" onClick={() => setMemilih(false)} className="w-fit text-[13px] font-semibold text-redup underline">Batal, tetap {LABEL_TOPIK_BANTUAN[topik!]}</button>
            )}
          </li>
        ) : (
          <li>
            <button type="button" onClick={() => setMemilih(true)} className="inline-flex min-h-11 items-center text-[13px] font-semibold text-hijau-tua underline">Ganti topik</button>
          </li>
        )}
      </ol>
      <form ref={form} action={kirim} className="grid gap-2 border-t border-garis p-3">
        <input type="hidden" name="topik" value={topik ?? ""} />
        {(galatLampiran || hasil.pesan) && <p role="alert" className="text-[13px] font-medium text-bahaya">{galatLampiran ?? hasil.pesan}</p>}
        {lampiran && <PratinjauLampiran lampiran={lampiran} onHapus={() => setLampiran(null)} />}
        <div className="flex items-end gap-1">
          <PilihLampiran lampiran={lampiran} onUbah={setLampiran} onGalat={setGalatLampiran} nonaktif={sibuk || !topik || memilih} />
          <label className="min-w-0 flex-1">
            <span className="sr-only">Tulis pesan</span>
            <textarea ref={isi} name="isi" rows={1} maxLength={2000} required={!lampiran} disabled={!topik || memilih}
              placeholder={topik && !memilih ? BALASAN_TOPIK[topik].contoh : "Pilih topik di atas dulu"}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); form.current?.requestSubmit(); } }}
              className="max-h-40 min-h-12 w-full resize-none rounded-2xl border border-garis-isian px-3.5 py-3 text-base leading-6 outline-none [field-sizing:content] focus:ring-2 focus:ring-hijau disabled:bg-netral-latar/60" />
          </label>
          <button type="submit" disabled={sibuk || !topik || memilih} aria-label="Kirim pesan" className="grid size-12 shrink-0 place-items-center rounded-full bg-hijau text-white disabled:opacity-50">
            <Ikon nama={sibuk ? "putar" : "kirim"} className={sibuk ? "animate-spin" : ""} />
          </button>
        </div>
        <p className="text-[12px] text-samar">Jangan kirim kata sandi atau tautan dari email.</p>
      </form>
    </div>
  );
}
