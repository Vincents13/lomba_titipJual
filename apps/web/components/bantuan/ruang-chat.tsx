"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { IsiLampiran, PilihLampiran, PratinjauLampiran, type Lampiran } from "@/components/bantuan/lampiran";
import { Ikon } from "@/components/ui/ikon";
import { buatKlienBrowser } from "@/lib/supabase/browser";
import { siapkanRealtime } from "@/lib/supabase/realtime";
import type { HasilPesan } from "@/server/bantuan/actions";
import type { PesanBantuan } from "@/server/bantuan/queries";

const JAM = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" });
const TGL = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", weekday: "long", day: "numeric", month: "long" });

type Props = {
  pesan: PesanBantuan[];
  aksi: (s: HasilPesan, f: FormData) => Promise<HasilPesan>;
  // "pengguna": pesan dari pengguna tampil di kanan. "admin": balasan admin di kanan.
  sisi: "pengguna" | "admin";
  tersembunyi?: Record<string, string>;
  kosong: string;
  // Bila diisi, kotak tulis diganti pesan ini (percakapan selesai).
  tertutup?: string;
};

// Ruang chat CS. Pesan baru masuk lewat Supabase Realtime (websocket): begitu ada baris baru di
// pesan_bantuan untuk percakapan ini, halaman dimuat ulang dari server. RLS memastikan hanya pemilik
// percakapan dan admin yang menerima. Cadangan: muat ulang saat tab kembali dibuka. Isi pesan tampil
// sebagai teks biasa; lampiran memakai URL bertanda tangan dari server.
export function RuangChat({ pesan, aksi, sisi, tersembunyi = {}, kosong, tertutup }: Props) {
  const router = useRouter();
  const [hasil, kirim, sibuk] = useActionState(aksi, {});
  const bawah = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [lampiran, setLampiran] = useState<Lampiran | null>(null);
  const [galatLampiran, setGalatLampiran] = useState<string | null>(null);
  const percakapanId = tersembunyi.percakapanId;

  // Lampiran dikosongkan setelah pesan terkirim (kunci berganti).
  useEffect(() => { setLampiran(null); }, [hasil.kunci]);

  useEffect(() => {
    if (!percakapanId) return;
    const supabase = buatKlienBrowser();
    let saluran: ReturnType<typeof supabase.channel> | null = null;
    let aktif = true;
    void (async () => {
      await siapkanRealtime(supabase);
      if (!aktif) return;
      saluran = supabase
        .channel(`bantuan:${percakapanId}`)
        .on("postgres_changes",
          { event: "INSERT", schema: "public", table: "pesan_bantuan", filter: `percakapan_id=eq.${percakapanId}` },
          () => router.refresh())
        .subscribe();
    })();
    const saatTerlihat = () => { if (document.visibilityState === "visible") router.refresh(); };
    document.addEventListener("visibilitychange", saatTerlihat);
    return () => {
      aktif = false;
      document.removeEventListener("visibilitychange", saatTerlihat);
      if (saluran) void supabase.removeChannel(saluran);
    };
  }, [percakapanId, router]);

  useEffect(() => { bawah.current?.scrollIntoView({ block: "end" }); }, [pesan.length]);

  let tglLalu = "";
  return (
    <div className="grid min-h-[60dvh] grid-rows-[1fr_auto] overflow-hidden rounded-2xl bg-white">
      <ol aria-live="polite" aria-label="Isi percakapan" className="grid content-start gap-2 overflow-y-auto bg-krem/60 p-4">
        {pesan.length === 0 && <li className="mx-auto max-w-sm py-10 text-center text-sm text-redup">{kosong}</li>}
        {pesan.map((p) => {
          const milikku = sisi === "admin" ? p.dariAdmin : !p.dariAdmin;
          const tgl = TGL.format(new Date(p.dibuatPada));
          const pemisah = tgl !== tglLalu;
          tglLalu = tgl;
          return (
            <li key={p.id} className="grid gap-2">
              {pemisah && <p className="mx-auto rounded-full bg-white px-3 py-1 text-[12px] text-redup">{tgl}</p>}
              <div className={`grid max-w-[82%] gap-1 rounded-2xl px-3.5 py-2.5 ${milikku ? "justify-self-end rounded-br-md bg-hijau text-white" : "justify-self-start rounded-bl-md bg-white"}`}>
                {!milikku && <p className="text-[12px] font-bold text-hijau-tua">{p.dariAdmin ? "CS TitipJual" : "Pengguna"}</p>}
                {p.lampiran && <IsiLampiran url={p.lampiran.url} jenis={p.lampiran.jenis} />}
                {p.isi && <p className="text-[15px] leading-relaxed break-words whitespace-pre-wrap">{p.isi}</p>}
                <p className={`justify-self-end text-[11px] tabular-nums ${milikku ? "text-white/80" : "text-samar"}`}>
                  {JAM.format(new Date(p.dibuatPada))}{milikku && p.dibaca ? " · dibaca" : ""}
                </p>
              </div>
            </li>
          );
        })}
        <div ref={bawah} />
      </ol>
      {tertutup ? (
        <p className="border-t border-garis p-4 text-center text-sm text-redup">{tertutup}</p>
      ) : (
      <form ref={form} action={kirim} key={hasil.kunci ?? 0} className="grid gap-2 border-t border-garis p-3">
        {Object.entries(tersembunyi).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
        {(galatLampiran || hasil.pesan) && <p role="alert" className="text-[13px] font-medium text-bahaya">{galatLampiran ?? hasil.pesan}</p>}
        {lampiran && <PratinjauLampiran lampiran={lampiran} onHapus={() => setLampiran(null)} />}
        <div className="flex items-end gap-1">
          <PilihLampiran lampiran={lampiran} onUbah={setLampiran} onGalat={setGalatLampiran} nonaktif={sibuk} />
          <label className="min-w-0 flex-1">
            <span className="sr-only">Tulis pesan</span>
            <textarea name="isi" rows={1} maxLength={2000} required={!lampiran} placeholder={lampiran ? "Tambah keterangan (opsional)…" : "Tulis pesan…"}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); form.current?.requestSubmit(); } }}
              className="max-h-40 min-h-12 w-full resize-none rounded-2xl border border-garis-isian px-3.5 py-3 text-base leading-6 outline-none [field-sizing:content] focus:ring-2 focus:ring-hijau" />
          </label>
          <button type="submit" disabled={sibuk} aria-label="Kirim pesan" className="grid size-12 shrink-0 place-items-center rounded-full bg-hijau text-white disabled:opacity-60">
            <Ikon nama={sibuk ? "putar" : "kirim"} className={sibuk ? "animate-spin" : ""} />
          </button>
        </div>
      </form>
      )}
    </div>
  );
}
