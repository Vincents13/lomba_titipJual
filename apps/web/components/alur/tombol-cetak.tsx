"use client";

import { useEffect } from "react";
import { kelasTombol } from "@/components/ui/gaya";

// Membuka dialog cetak sekali saat halaman siap, dan menyediakan tombol untuk mengulang.
export function TombolCetak() {
  useEffect(() => {
    const t = setTimeout(() => window.print(), 400);
    return () => clearTimeout(t);
  }, []);
  return <button type="button" onClick={() => window.print()} className={kelasTombol("utama", false, "min-h-11 px-4 text-sm")}>Cetak / Simpan PDF</button>;
}
