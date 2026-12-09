"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Ikon } from "@/components/ui/ikon";
import { buatKlienBrowser } from "@/lib/supabase/browser";
import { siapkanRealtime } from "@/lib/supabase/realtime";

// Lonceng di kepala aplikasi. Angka awal dari server; notifikasi baru menambah angka lewat
// Realtime (RLS memastikan hanya baris milik penerima yang dikirim).
export function Lonceng({ penggunaId, jumlahAwal, href }: { penggunaId: string; jumlahAwal: number; href: string }) {
  const [jumlah, setJumlah] = useState(jumlahAwal);

  // Angka dari server lebih baru setelah navigasi (misalnya setelah notifikasi dibuka).
  useEffect(() => setJumlah(jumlahAwal), [jumlahAwal]);

  useEffect(() => {
    const supabase = buatKlienBrowser();
    let saluran: ReturnType<typeof supabase.channel> | null = null;
    let aktif = true;
    void (async () => {
      await siapkanRealtime(supabase);
      if (!aktif) return;
      saluran = supabase
        .channel(`notifikasi:${penggunaId}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "notifikasi", filter: `penerima_id=eq.${penggunaId}` },
          () => setJumlah((n) => n + 1),
        )
        .subscribe();
    })();
    return () => {
      aktif = false;
      if (saluran) void supabase.removeChannel(saluran);
    };
  }, [penggunaId]);

  const label = jumlah > 0 ? `Notifikasi, ${jumlah} belum dibaca` : "Notifikasi";
  return (
    <Link
      href={href}
      aria-label={label}
      className="relative flex size-11 items-center justify-center rounded-xl text-redup hover:bg-krem hover:text-tinta focus-visible:outline-2 focus-visible:outline-aksen"
    >
      <Ikon nama="lonceng" />
      {jumlah > 0 && (
        <span className="absolute top-1.5 right-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-bahaya px-1 text-[11px] leading-none font-bold text-white ring-2 ring-white">
          {jumlah > 99 ? "99+" : jumlah}
        </span>
      )}
    </Link>
  );
}
