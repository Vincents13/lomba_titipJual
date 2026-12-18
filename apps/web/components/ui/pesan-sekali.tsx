"use client";

import { useEffect, type ReactNode } from "react";
import { Pesan } from "@/components/ui/pesan";

type Jenis = Parameters<typeof Pesan>[0]["jenis"];

// Pesan hasil aksi yang dibawa lewat alamat (mis. ?ajakan=ditolak). Begitu tampil, parameter itu
// dihapus dari alamat supaya pesan tidak muncul lagi saat halaman dimuat ulang atau dibagikan.
export function PesanSekali({ hapus, jenis = "sukses", children }: {
  hapus: string[];
  jenis?: Jenis;
  children: ReactNode;
}) {
  useEffect(() => {
    const url = new URL(window.location.href);
    let berubah = false;
    for (const k of hapus) if (url.searchParams.has(k)) { url.searchParams.delete(k); berubah = true; }
    if (berubah) window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    // Hanya sekali saat tampil.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <Pesan jenis={jenis} className="print:hidden">{children}</Pesan>;
}
