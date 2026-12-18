"use client";

import { useEffect, useRef, useState } from "react";
import { Kartu } from "@/components/ui/kartu";
import { kelasTombol } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";
import { Pesan } from "@/components/ui/pesan";
import { rupiah } from "@/lib/format/angka";
import { tanggalJam, tanggalPendek } from "@/lib/format/tanggal";
import { tautanWa } from "@/lib/format/wa";
import { buatTautanNota } from "@/server/nota/actions";
import { Lembar } from "./lembar";

type Aksi = "wa" | "salin";

type Props = {
  notaId: string;
  nomor: string;
  total: number;
  namaToko: string;
  namaUmkm: string;
  tokoTerdaftar: boolean;
  // Sudah dinormalkan ke 62…; null bila toko tidak punya nomor.
  noWa: string | null;
  tautanAktif: { dibuatPada: string; kedaluwarsaPada: string } | null;
};

function urlTautan(token: string): string {
  const dasar = (process.env.NEXT_PUBLIC_SITE_URL || window.location.origin).replace(/\/+$/, "");
  return `${dasar}/n/${token}`;
}

// Bagikan tautan nota (frame 07 bagian bawah). Token dibuat sekali per kunjungan halaman, saat
// salah satu tombol pertama kali ditekan, lalu dipakai ulang kedua tombol. Token hanya ada di
// memori komponen ini: tidak masuk URL halaman, log, atau analitik.
export function BagikanTautan({ notaId, nomor, total, namaToko, namaUmkm, tokoTerdaftar, noWa, tautanAktif }: Props) {
  const token = useRef<string | null>(null);
  const [adaToken, setAdaToken] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [disalin, setDisalin] = useState(false);
  const [tertunda, setTertunda] = useState<Aksi | null>(null);
  const jedaSalin = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (jedaSalin.current) clearTimeout(jedaSalin.current);
  }, []);

  function pesanWa(url: string) {
    return `Halo ${namaToko}, ini nota setoran ${nomor} dari ${namaUmkm}: total ${rupiah(total)}. ${tokoTerdaftar ? "Cek dan konfirmasi" : "Lihat notanya"} di sini: ${url}`;
  }

  async function ambilToken(): Promise<string | null> {
    if (token.current) return token.current;
    setSibuk(true);
    setGalat(null);
    try {
      const hasil = await buatTautanNota(notaId);
      if (!hasil.token) {
        setGalat(hasil.pesan ?? "Tautan gagal dibuat. Coba lagi.");
        return null;
      }
      token.current = hasil.token;
      setAdaToken(true);
      return hasil.token;
    } catch {
      setGalat("Tautan gagal dibuat. Periksa koneksi internet, lalu coba lagi.");
      return null;
    } finally {
      setSibuk(false);
    }
  }

  function tandaiDisalin() {
    setDisalin(true);
    if (jedaSalin.current) clearTimeout(jedaSalin.current);
    jedaSalin.current = setTimeout(() => setDisalin(false), 3000);
  }

  // Dipanggil langsung dari klik (tombol atau "Buat tautan baru") agar browser mengizinkan
  // membuka jendela dan menulis ke clipboard walau token baru dibuat setelah menunggu server.
  async function jalankan(aksi: Aksi) {
    if (aksi === "wa") {
      if (token.current) {
        window.open(tautanWa(noWa, pesanWa(urlTautan(token.current))), "_blank", "noopener,noreferrer");
        return;
      }
      // Jendela dibuka saat klik, lalu diarahkan setelah token siap (mencegah pemblokir pop-up).
      const jendela = window.open("", "_blank");
      const t = await ambilToken();
      if (!t) {
        jendela?.close();
        return;
      }
      const tujuan = tautanWa(noWa, pesanWa(urlTautan(t)));
      if (jendela) {
        jendela.opener = null;
        jendela.location.href = tujuan;
      } else {
        window.location.href = tujuan;
      }
      return;
    }

    try {
      if (token.current) {
        await navigator.clipboard.writeText(urlTautan(token.current));
      } else if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        // Safari: isi clipboard boleh berupa janji yang selesai setelah token dibuat.
        const isi = ambilToken().then((t) => {
          if (!t) throw new Error("tanpa token");
          return new Blob([urlTautan(t)], { type: "text/plain" });
        });
        await navigator.clipboard.write([new ClipboardItem({ "text/plain": isi })]);
      } else {
        const t = await ambilToken();
        if (!t) return;
        await navigator.clipboard.writeText(urlTautan(t));
      }
      tandaiDisalin();
    } catch {
      // Token mungkin sudah dibuat; tekan sekali lagi akan menyalin tanpa menunggu server.
      if (token.current) setGalat("Tautan belum tersalin. Tekan Salin tautan sekali lagi.");
    }
  }

  function tekan(aksi: Aksi) {
    if (sibuk) return;
    if (!token.current && tautanAktif) {
      setTertunda(aksi);
      return;
    }
    void jalankan(aksi);
  }

  return (
    <Kartu className="grid gap-3 lg:p-5">
      <Pesan jenis="info">
        {tokoTerdaftar
          ? "Toko membuka tautan lalu masuk ke akunnya untuk menanggapi."
          : "Toko dapat membuka tautan tanpa akun untuk melihat nota dan menandai sudah dibayar."}
      </Pesan>
      {tautanAktif && !adaToken && (
        <p className="text-[13px] leading-[18px] text-redup">
          Tautan terakhir dibuat {tanggalJam(tautanAktif.dibuatPada)}, berlaku sampai{" "}
          {tanggalPendek(tautanAktif.kedaluwarsaPada)}.
        </p>
      )}
      {galat && <Pesan jenis="galat">{galat}</Pesan>}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => tekan("wa")} disabled={sibuk} aria-busy={sibuk} className={kelasTombol("utama", true)}>
          <Ikon nama={sibuk ? "putar" : "chat"} className={sibuk ? "animate-spin" : undefined} />
          Bagikan lewat WA
        </button>
        <button type="button" onClick={() => tekan("salin")} disabled={sibuk} className={kelasTombol("garis", true)}>
          <Ikon nama={disalin ? "centang" : "dokumen"} />
          Salin tautan
        </button>
      </div>
      <p role="status" className="min-h-[18px] text-center text-[13px] leading-[18px] font-medium text-aksen-tua">
        {disalin ? "Tautan disalin." : ""}
      </p>

      <Lembar terbuka={tertunda !== null} onTutup={() => setTertunda(null)} judul="Buat tautan baru?">
        <p className="text-sm text-redup">Tautan yang pernah dikirim akan berhenti berlaku.</p>
        <button
          type="button"
          onClick={() => {
            const aksi = tertunda;
            setTertunda(null);
            if (aksi) void jalankan(aksi);
          }}
          className={kelasTombol("utama", true)}
        >
          Buat tautan baru
        </button>
      </Lembar>
    </Kartu>
  );
}
