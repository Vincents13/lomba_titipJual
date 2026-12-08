import { Ikon } from "./ikon";
import { gabung } from "./gaya";

// Logo TitipJual: ikon tas di kotak terakota + nama. Selalu terakota di kedua peran.
export function Logo({ kecil = false, className }: { kecil?: boolean; className?: string }) {
  return (
    <span className={gabung("inline-flex items-center gap-2.5", className)}>
      <span
        className={gabung(
          "flex items-center justify-center rounded-xl bg-terra-600 text-white",
          kecil ? "size-9" : "size-11",
        )}
      >
        <Ikon nama="tas" ukuran={kecil ? 20 : 24} />
      </span>
      <span className={gabung("font-extrabold tracking-[-0.4px] text-tinta", kecil ? "text-lg" : "text-xl")}>
        TitipJual
      </span>
    </span>
  );
}
