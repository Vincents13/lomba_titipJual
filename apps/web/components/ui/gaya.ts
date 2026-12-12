// Kelas Tailwind bersama untuk tombol dan kolom isian (ukuran mengikuti design system:
// tombol min. 48px, radius 12px; kolom 48px, radius 8px). Target sentuh >= 44px untuk HP.

export function gabung(...kelas: Array<string | false | null | undefined>): string {
  return kelas.filter(Boolean).join(" ");
}

// "bahaya" untuk konfirmasi akhir aksi yang menolak atau membatalkan; "garisBahaya" untuk tombol pembukanya.
export type VarianTombol = "utama" | "garis" | "teks" | "bahaya" | "garisBahaya";

const DASAR_TOMBOL =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold " +
  "transition-colors select-none focus-visible:outline-2 focus-visible:outline-offset-2 " +
  "focus-visible:outline-aksen disabled:cursor-not-allowed disabled:opacity-60";

const VARIAN_TOMBOL: Record<VarianTombol, string> = {
  utama: "bg-aksen text-white shadow-halus hover:bg-aksen-tua active:bg-aksen-tua",
  garis: "border-[1.5px] border-aksen bg-white text-aksen-tua hover:bg-aksen-lembut active:bg-aksen-lembut",
  teks: "min-h-11 px-2 text-aksen-tua hover:underline",
  bahaya: "bg-bahaya text-white shadow-halus hover:bg-bahaya/90 active:bg-bahaya/90 focus-visible:outline-bahaya",
  garisBahaya: "border-[1.5px] border-bahaya/60 bg-white text-bahaya hover:bg-bahaya-latar active:bg-bahaya-latar focus-visible:outline-bahaya",
};

export function kelasTombol(varian: VarianTombol = "utama", penuh = false, tambahan?: string) {
  return gabung(DASAR_TOMBOL, VARIAN_TOMBOL[varian], penuh && "w-full", tambahan);
}

export const kelasMasukan =
  "block min-h-12 w-full rounded-lg border border-garis bg-white px-3.5 text-base text-tinta " +
  "placeholder:text-redup/60 transition-colors focus:border-aksen focus:outline-none " +
  "focus:ring-3 focus:ring-aksen/15 aria-invalid:border-bahaya aria-invalid:ring-bahaya/10 " +
  "disabled:bg-krem disabled:text-redup";
