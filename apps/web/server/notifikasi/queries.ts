import "server-only";

import { cache } from "react";
import { buatKlienServer } from "@/server/supabase/server";

// Notifikasi hanya bisa dibaca penerimanya (RLS), jadi kueri tidak menyaring pemilik lagi.

export type Notifikasi = {
  id: number;
  jenis: string;
  judul: string;
  isi: string | null;
  tautan: string | null;
  dibaca: boolean;
  dibuatPada: string;
};

// Dipakai kepala aplikasi di setiap halaman; cache() mencegah kueri ganda dalam satu render.
export const jumlahBelumDibaca = cache(async (): Promise<number> => {
  const supabase = await buatKlienServer();
  const { count } = await supabase
    .from("notifikasi")
    .select("id", { count: "exact", head: true })
    .is("dibaca_pada", null);
  return count ?? 0;
});

export async function daftarNotifikasi(batas = 50): Promise<Notifikasi[]> {
  const supabase = await buatKlienServer();
  const { data } = await supabase
    .from("notifikasi")
    .select("id, jenis, judul, isi, tautan, dibaca_pada, dibuat_pada")
    .order("dibuat_pada", { ascending: false })
    .limit(batas);
  return (data ?? []).map((n) => ({
    id: n.id,
    jenis: n.jenis,
    judul: n.judul,
    isi: n.isi,
    tautan: n.tautan,
    dibaca: n.dibaca_pada !== null,
    dibuatPada: n.dibuat_pada,
  }));
}
