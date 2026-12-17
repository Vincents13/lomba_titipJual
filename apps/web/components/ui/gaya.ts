// Kelas Tailwind bersama untuk tombol dan kolom isian (ukuran mengikuti design system:
// tombol min. 48px, radius 12px; kolom 48px, radius 8px). Target sentuh >= 44px untuk HP.

export function gabung(...kelas: Array<string | false | null | undefined>): string {
  return kelas.filter(Boolean).join(" ");
}

// "bahaya" untuk konfirmasi akhir aksi yang menolak atau membatalkan; "garisBahaya" untuk tombol pembukanya.
export type VarianTombol = "utama" | "garis" | "teks" | "bahaya" | "garisBahaya";

const DASAR_TOMBOL =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-base font-semibold " +
  "transition-colors select-none focus-visible:outline-2 focus-visible:outline-offset-2 " +
  "focus-visible:outline-aksen disabled:cursor-not-allowed disabled:opacity-60";

const VARIAN_TOMBOL: Record<VarianTombol, string> = {
  utama: "bg-aksen text-white hover:bg-aksen-tua active:bg-aksen-tua",
  garis: "border border-garis-isian bg-white text-tinta hover:bg-krem active:bg-krem",
  teks: "min-h-11 px-2 text-aksen hover:underline",
  bahaya: "bg-bahaya text-white shadow-halus hover:bg-bahaya/90 active:bg-bahaya/90 focus-visible:outline-bahaya",
  garisBahaya: "border-[1.5px] border-bahaya/60 bg-white text-bahaya hover:bg-bahaya-latar active:bg-bahaya-latar focus-visible:outline-bahaya",
};

export function kelasTombol(varian: VarianTombol = "utama", penuh = false, tambahan?: string) {
  return gabung(DASAR_TOMBOL, VARIAN_TOMBOL[varian], penuh && "w-full", tambahan);
}

export const kelasMasukan =
  "block min-h-12 w-full rounded-xl border border-garis-isian bg-white px-3.5 text-base text-tinta " +
  "placeholder:text-samar transition-colors focus:border-aksen-tua focus:outline-none " +
  "focus:ring-2 focus:ring-aksen-tua aria-invalid:border-bahaya aria-invalid:ring-bahaya/20 " +
  "disabled:bg-krem disabled:text-redup";
