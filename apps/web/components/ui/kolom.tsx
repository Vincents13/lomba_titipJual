import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";
import { Ikon, type NamaIkon } from "./ikon";
import { gabung, kelasMasukan } from "./gaya";

type PropsKolom = {
  id: string;
  label: ReactNode;
  galat?: string;
  petunjuk?: ReactNode;
  wajib?: boolean;
  className?: string;
  children: ReactNode;
};

// Label + isian + petunjuk + pesan galat. Isian di dalamnya memakai id yang sama dan
// atribut idPetunjuk/idGalat dari fungsi `keteranganKolom` agar pembaca layar ikut membacanya.
export function Kolom({ id, label, galat, petunjuk, wajib, className, children }: PropsKolom) {
  return (
    <div className={gabung("grid content-start gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-semibold text-tinta">
        {label}
        {wajib && (
          <span className="text-bahaya" aria-hidden="true">
            {" "}
            *
          </span>
        )}
      </label>
      {children}
      {petunjuk && !galat && (
        <p id={`${id}-petunjuk`} className="text-[13px] leading-[18px] font-medium text-redup">
          {petunjuk}
        </p>
      )}
      {galat && (
        <p id={`${id}-galat`} className="flex items-start gap-1.5 text-[13px] leading-[18px] font-medium text-bahaya">
          <Ikon nama="peringatan" ukuran={16} className="mt-px shrink-0" />
          {galat}
        </p>
      )}
    </div>
  );
}

// Atribut aksesibilitas untuk isian di dalam <Kolom>.
export function keteranganKolom(id: string, galat?: string, petunjuk?: ReactNode) {
  return {
    id,
    "aria-invalid": galat ? true : undefined,
    "aria-describedby": galat ? `${id}-galat` : petunjuk ? `${id}-petunjuk` : undefined,
  } as const;
}

type PropsMasukan = InputHTMLAttributes<HTMLInputElement> & {
  ikon?: NamaIkon;
  awalan?: string;
  akhiran?: string;
};

// <input> bergaya design system, dengan ikon di kanan atau awalan "Rp" / akhiran "%".
export function Masukan({ ikon, awalan, akhiran, className, ...sisa }: PropsMasukan) {
  return (
    <div className="relative">
      {awalan && (
        <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-base text-redup">
          {awalan}
        </span>
      )}
      <input
        className={gabung(
          kelasMasukan,
          awalan && "pl-10",
          (ikon || akhiran) && "pr-11",
          className,
        )}
        {...sisa}
      />
      {(ikon || akhiran) && (
        <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-redup">
          {ikon ? <Ikon nama={ikon} /> : akhiran}
        </span>
      )}
    </div>
  );
}

type PropsPilih = SelectHTMLAttributes<HTMLSelectElement> & {
  pilihan: Array<{ nilai: string; label: string }>;
  teksKosong?: string;
};

// <select> asli (di HP membuka pemilih bawaan yang mudah dipakai) dengan panah khusus.
export function Pilih({ pilihan, teksKosong = "Pilih salah satu", className, ...sisa }: PropsPilih) {
  return (
    <div className="relative">
      <select className={gabung(kelasMasukan, "appearance-none pr-11", className)} {...sisa}>
        <option value="">{teksKosong}</option>
        {pilihan.map((p) => (
          <option key={p.nilai} value={p.nilai}>
            {p.label}
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-tinta">
        <Ikon nama="chevronBawah" />
      </span>
    </div>
  );
}

type PropsChip = {
  nama: string;
  jenis?: "checkbox" | "radio";
  pilihan: Array<{ nilai: string; label: string }>;
  terpilih?: string[];
  label: string;
  galat?: string;
};

// Pilihan berbentuk chip (Camilan, Kue basah, ...). Tetap checkbox/radio asli agar bisa
// dipakai keyboard dan pembaca layar; tampilannya diatur lewat has-checked.
export function PilihanChip({ nama, jenis = "checkbox", pilihan, terpilih = [], label, galat }: PropsChip) {
  return (
    <fieldset className="grid gap-1.5" aria-describedby={galat ? `${nama}-galat` : undefined}>
      <legend className="mb-1.5 text-sm font-semibold text-tinta">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {pilihan.map((p) => (
          <label
            key={p.nilai}
            className={gabung(
              "inline-flex min-h-11 cursor-pointer items-center rounded-full border border-garis bg-white px-4 text-sm font-medium text-tinta transition-colors",
              "has-checked:border-aksen has-checked:bg-aksen-lembut has-checked:font-semibold has-checked:text-aksen-lembut-teks",
              "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-aksen",
            )}
          >
            <input
              type={jenis}
              name={nama}
              value={p.nilai}
              defaultChecked={terpilih.includes(p.nilai)}
              className="sr-only"
            />
            {p.label}
          </label>
        ))}
      </div>
      {galat && (
        <p id={`${nama}-galat`} className="flex items-start gap-1.5 text-[13px] leading-[18px] font-medium text-bahaya">
          <Ikon nama="peringatan" ukuran={16} className="mt-px shrink-0" />
          {galat}
        </p>
      )}
    </fieldset>
  );
}
