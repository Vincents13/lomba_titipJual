import Link from "next/link";
import type { ReactNode } from "react";
import { Ikon, type NamaIkon } from "@/components/ui/ikon";
import { gabung } from "@/components/ui/gaya";
import { normalkanNoWa, tautanWa } from "@/lib/format/wa";

// Chip status (PANDUAN-UIUX tabel 4.2): satu status, satu tampilan untuk kedua peran.
const GAYA_STATUS = {
  menunggu: "bg-tunggu-latar text-tunggu",
  belum: "bg-netral-latar text-netral-teks",
  dibayar: "bg-info-latar text-info",
  lunas: "bg-sukses-latar text-sukses",
  bahaya: "bg-bahaya-latar text-bahaya-teks",
} as const;

const PETA_STATUS: Record<string, { label: string; gaya: keyof typeof GAYA_STATUS; ikon?: NamaIkon }> = {
  menunggu_konfirmasi: { label: "Menunggu konfirmasi", gaya: "menunggu" },
  disanggah: { label: "Perlu revisi", gaya: "bahaya", ikon: "peringatan" },
  belum_dibayar: { label: "Belum dibayar", gaya: "belum" },
  dibayar_menurut_toko: { label: "Dibayar menurut toko", gaya: "dibayar" },
  lunas: { label: "Lunas", gaya: "lunas", ikon: "centang" },
  terlambat: { label: "Terlambat", gaya: "bahaya", ikon: "jam" },
  bermasalah: { label: "Bermasalah", gaya: "bahaya", ikon: "peringatan" },
  diajukan: { label: "Menunggu jawaban toko", gaya: "menunggu" },
  aktif: { label: "Aktif", gaya: "lunas" },
};

export function ChipStatus({ status, label }: { status: string; label?: string }) {
  const s = PETA_STATUS[status] ?? { label: status, gaya: "belum" as const };
  return (
    <span className={gabung("inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold", GAYA_STATUS[s.gaya])}>
      {s.ikon && <Ikon nama={s.ikon} ukuran={14} />}
      {label ?? s.label}
    </span>
  );
}

// Tombol "Chat WhatsApp" (pengganti chat dalam aplikasi). Hanya ditampilkan untuk pengguna login.
export function TombolWa({ noWa, pesan, label = "Chat WhatsApp", kecil = false }: {
  noWa: string | null | undefined;
  pesan?: string;
  label?: string;
  kecil?: boolean;
}) {
  if (!noWa) return null;
  return (
    <a
      href={tautanWa(normalkanNoWa(noWa), pesan ?? "")}
      target="_blank"
      rel="noopener noreferrer"
      className={gabung(
        "inline-flex items-center justify-center gap-2 rounded-xl border border-garis-isian bg-white font-semibold text-tinta hover:bg-krem focus-visible:outline-2 focus-visible:outline-aksen-tua",
        kecil ? "min-h-11 px-3 text-sm" : "min-h-12 px-4",
      )}
    >
      <Ikon nama="wa" ukuran={20} className="text-hijau" />
      {label}
    </a>
  );
}

export function JudulHalaman({ judul, sub, kembali, kembaliHpSaja = false, aksi }: {
  judul: string;
  sub?: ReactNode;
  kembali?: { href: string; label: string };
  // Halaman menu utama: di laptop menunya ada di sidebar, jadi tautan kembali hanya untuk HP.
  kembaliHpSaja?: boolean;
  aksi?: ReactNode;
}) {
  return (
    <header className="grid gap-1">
      {kembali && (
        <Link href={kembali.href} className={`-ml-1 inline-flex min-h-11 w-fit items-center gap-1 text-sm font-semibold text-aksen-tua${kembaliHpSaja ? " lg:hidden" : ""}`}>
          <Ikon nama="kembali" ukuran={18} />
          {kembali.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[28px] leading-9 font-bold tracking-[-0.3px]">{judul}</h1>
          {sub && <p className="mt-1 text-sm text-redup">{sub}</p>}
        </div>
        {aksi}
      </div>
    </header>
  );
}

export function Halaman({ children, sempit = false }: { children: ReactNode; sempit?: boolean }) {
  return (
    <main className={gabung("mx-auto grid w-full gap-4 px-4 pt-4 pb-6 lg:px-8 lg:pt-8", sempit ? "max-w-xl" : "max-w-[1200px]")}>
      {children}
    </main>
  );
}

// Tab sederhana berbasis tautan (?tab=...), tetap bisa dibagikan dan dibuka ulang.
export function TabTautan({ tab, aktif, dasar, kueri = "" }: { tab: Array<{ nilai: string; label: string }>; aktif: string; dasar: string; kueri?: string }) {
  return (
    <nav aria-label="Pilih tampilan" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
      {tab.map((t) => (
        <Link
          key={t.nilai}
          href={`${dasar}?tab=${t.nilai}${kueri}`}
          aria-current={t.nilai === aktif ? "page" : undefined}
          className={gabung(
            "inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-semibold",
            t.nilai === aktif ? "bg-aksen text-white" : "border border-garis-isian bg-white text-tinta hover:bg-krem",
          )}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

export function Angka({ label, nilai, sub, nada }: { label: string; nilai: string; sub?: string; nada?: "baik" | "buruk" }) {
  return (
    <div className="grid gap-0.5 rounded-2xl bg-white p-4">
      <span className="text-[13px] text-redup">{label}</span>
      <strong className={gabung("text-xl tabular-nums", nada === "buruk" && "text-bahaya-teks", nada === "baik" && "text-hijau-tua")}>{nilai}</strong>
      {sub && <span className="text-[12px] text-samar">{sub}</span>}
    </div>
  );
}

const FMT = new Intl.DateTimeFormat("id-ID", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
export function tglPendek(tanggal: string | null | undefined): string {
  if (!tanggal) return "-";
  const [t, b, h] = tanggal.slice(0, 10).split("-").map(Number);
  return FMT.format(new Date(Date.UTC(t, b - 1, h)));
}
const FMT_JAM = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
export function tglJam(iso: string): string {
  return FMT_JAM.format(new Date(iso));
}
