"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent, type KeyboardEvent } from "react";
import { gabung, kelasMasukan } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { Pesan } from "@/components/ui/pesan";
import { tanggalJam } from "@/lib/format/tanggal";
import { buatKlienBrowser } from "@/lib/supabase/browser";
import { kirimPesan, type PesanChat } from "@/server/kemitraan/actions";

type PesanTampil = PesanChat & { terkirim: boolean };

function tambahUnik(daftar: PesanTampil[], baru: PesanTampil): PesanTampil[] {
  if (daftar.some((p) => p.id === baru.id)) return daftar;
  return [...daftar, baru].sort((a, b) => a.dibuatPada.localeCompare(b.dibuatPada));
}

// Chat kemitraan. Pesan baru dari pihak lain masuk lewat Supabase Realtime (dibatasi RLS),
// pesan sendiri tampil seketika lalu diganti versi dari database setelah tersimpan.
export function PanelChat({
  kemitraanId,
  penggunaId,
  namaLawan,
  awal,
  bisaKirim,
}: {
  kemitraanId: string;
  penggunaId: string;
  namaLawan: string;
  awal: PesanChat[];
  bisaKirim: boolean;
}) {
  const [daftar, setDaftar] = useState<PesanTampil[]>(() => awal.map((p) => ({ ...p, terkirim: true })));
  const [isi, setIsi] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [sedangKirim, mulaiKirim] = useTransition();
  const wadah = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const supabase = buatKlienBrowser();
    let saluran: ReturnType<typeof supabase.channel> | null = null;
    let aktif = true;

    // Token sesi harus dipasang sebelum bergabung ke kanal. Tanpa itu Realtime menganggap
    // pengguna anonim, RLS menolak, dan langganan gagal ("invalid column for filter").
    void (async () => {
      const { data } = await supabase.auth.getSession();
      await supabase.realtime.setAuth(data.session?.access_token ?? null);
      if (!aktif) return;
      saluran = supabase
        .channel(`pesan:${kemitraanId}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "pesan", filter: `kemitraan_id=eq.${kemitraanId}` },
          (muatan) => {
            const b = muatan.new as { id: number; pengirim_id: string; isi: string; dibuat_pada: string };
            setDaftar((lama) =>
              tambahUnik(lama, {
                id: b.id,
                pengirimId: b.pengirim_id,
                isi: b.isi,
                dibuatPada: b.dibuat_pada,
                terkirim: true,
              }),
            );
          },
        )
        .subscribe((status, galat) => {
          if (process.env.NODE_ENV !== "production" && (status === "CHANNEL_ERROR" || status === "TIMED_OUT")) {
            console.warn("[chat] langganan gagal", status, galat?.message ?? "");
          }
        });
    })();

    return () => {
      aktif = false;
      if (saluran) void supabase.removeChannel(saluran);
    };
  }, [kemitraanId]);

  // Gulir ke pesan terbaru setiap ada pesan masuk atau terkirim.
  useEffect(() => {
    const el = wadah.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [daftar.length]);

  function kirim(e?: FormEvent) {
    e?.preventDefault();
    const teks = isi.trim();
    if (!teks || sedangKirim) return;
    const sementara: PesanTampil = {
      id: -Date.now(),
      pengirimId: penggunaId,
      isi: teks,
      dibuatPada: new Date().toISOString(),
      terkirim: false,
    };
    setDaftar((lama) => [...lama, sementara]);
    setIsi("");
    setGalat(null);
    mulaiKirim(async () => {
      const hasil = await kirimPesan(kemitraanId, teks);
      setDaftar((lama) => {
        const tanpa = lama.filter((p) => p.id !== sementara.id);
        return "pesan" in hasil ? tambahUnik(tanpa, { ...hasil.pesan, terkirim: true }) : tanpa;
      });
      if ("galat" in hasil) {
        setGalat(hasil.galat);
        setIsi(teks);
      }
    });
  }

  // Laptop: Enter mengirim, Shift+Enter baris baru. HP memakai tombol Kirim.
  function tekanTombol(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia("(pointer: fine)").matches) {
      e.preventDefault();
      kirim();
    }
  }

  return (
    <div className="grid gap-3">
      <div ref={wadah} className="grid max-h-[55dvh] gap-2.5 overflow-y-auto overscroll-contain pr-1" aria-live="polite">
        {daftar.length === 0 && <p className="text-sm text-redup">Belum ada pesan. Mulai percakapan di sini.</p>}
        {daftar.map((p) => {
          const milikSaya = p.pengirimId === penggunaId;
          return (
            <div key={p.id} className={gabung("flex", milikSaya ? "justify-end" : "justify-start")}>
              <div
                className={gabung(
                  "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-5",
                  milikSaya ? "rounded-br-md bg-aksen text-white" : "rounded-bl-md bg-krem text-tinta",
                  !p.terkirim && "opacity-70",
                )}
              >
                {!milikSaya && <p className="mb-0.5 text-[12px] font-bold">{namaLawan}</p>}
                <p className="break-words whitespace-pre-line">{p.isi}</p>
                <p className={gabung("mt-1 text-[11px]", milikSaya ? "text-white/80" : "text-redup")}>
                  {p.terkirim ? tanggalJam(p.dibuatPada) : "Mengirim…"}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {galat && <Pesan jenis="galat">{galat}</Pesan>}

      {bisaKirim ? (
        <form onSubmit={kirim} className="flex items-end gap-2">
          <label htmlFor="isi-pesan" className="sr-only">
            Tulis pesan untuk {namaLawan}
          </label>
          <textarea
            id="isi-pesan"
            rows={1}
            maxLength={2000}
            value={isi}
            onChange={(e) => setIsi(e.currentTarget.value)}
            onKeyDown={tekanTombol}
            placeholder={`Tulis pesan untuk ${namaLawan}`}
            className={gabung(kelasMasukan, "max-h-32 min-h-12 flex-1 resize-none py-3 leading-6 [field-sizing:content]")}
          />
          <button
            type="submit"
            disabled={!isi.trim() || sedangKirim}
            aria-label="Kirim pesan"
            className="grid size-12 shrink-0 place-items-center rounded-xl bg-aksen text-white transition-opacity hover:bg-aksen-tua focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen disabled:opacity-40"
          >
            <Ikon nama="panahKanan" />
          </button>
        </form>
      ) : (
        <p className="text-[13px] text-redup">Kemitraan ini sudah tidak berjalan, jadi pesan baru tidak bisa dikirim.</p>
      )}
    </div>
  );
}
