"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Ikon, type NamaIkon } from "./ikon";
import { kelasTombol, type VarianTombol } from "./gaya";

type Props = {
  children: ReactNode;
  ikon?: NamaIkon;
  teksProses?: string;
  varian?: VarianTombol;
  penuh?: boolean;
  name?: string;
  value?: string;
  formNoValidate?: boolean;
};

// Tombol kirim yang terkunci selama form diproses, mencegah kiriman ganda saat sinyal lambat.
export function TombolKirim({
  children,
  ikon,
  teksProses = "Memproses…",
  varian = "utama",
  penuh = true,
  name,
  value,
  formNoValidate,
}: Props) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      name={name}
      value={value}
      formNoValidate={formNoValidate}
      disabled={pending}
      aria-busy={pending}
      className={kelasTombol(varian, penuh)}
    >
      {pending ? (
        <>
          <Ikon nama="putar" className="animate-spin" />
          {teksProses}
        </>
      ) : (
        <>
          {ikon && <Ikon nama={ikon} />}
          {children}
        </>
      )}
    </button>
  );
}
