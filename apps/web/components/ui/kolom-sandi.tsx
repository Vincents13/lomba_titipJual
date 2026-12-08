"use client";

import { useState, type InputHTMLAttributes } from "react";
import { Ikon } from "./ikon";
import { gabung, kelasMasukan } from "./gaya";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type">;

// Kolom kata sandi dengan tombol tampilkan/sembunyikan. Di HP, melihat sandi yang diketik
// mengurangi salah ketik tanpa perlu kolom "ulangi kata sandi".
export function KolomSandi({ className, ...sisa }: Props) {
  const [terlihat, setTerlihat] = useState(false);

  return (
    <div className="relative">
      <input
        type={terlihat ? "text" : "password"}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className={gabung(kelasMasukan, "pr-12", className)}
        {...sisa}
      />
      <button
        type="button"
        onClick={() => setTerlihat((v) => !v)}
        aria-label={terlihat ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
        aria-pressed={terlihat}
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-lg text-redup hover:text-tinta focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-aksen"
      >
        <Ikon nama={terlihat ? "mataTertutup" : "mata"} />
      </button>
    </div>
  );
}
