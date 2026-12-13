import "server-only";
import type { Peran } from "@/lib/auth/peran";
import { buatKlienServer } from "@/server/supabase/server";

export type StatusVerifikasi = {
  terverifikasiPada: string | null;
  terakhir: {
    status: "menunggu" | "disetujui" | "ditolak";
    diajukanPada: string;
    diputuskanPada: string | null;
    alasanTolak: string | null;
  } | null;
  noWa: string | null;
  alamat: string | null;
};

// Status verifikasi akun yang sedang masuk, beserta data yang akan diperiksa admin.
export async function statusVerifikasiSaya(pengguna: { id: string; peran: Peran }): Promise<StatusVerifikasi> {
  const db = await buatKlienServer();
  const [profil, usaha, terakhir] = await Promise.all([
    db.from("profiles").select("no_wa").eq("id", pengguna.id).maybeSingle(),
    pengguna.peran === "toko"
      ? db.from("toko").select("terverifikasi_pada, alamat, kelurahan, kota").eq("id", pengguna.id).maybeSingle()
      : db.from("umkm").select("terverifikasi_pada, kelurahan, kecamatan, kota").eq("id", pengguna.id).maybeSingle(),
    db.from("verifikasi_akun")
      .select("status, diajukan_pada, diputuskan_pada, alasan_tolak")
      .eq("pengguna_id", pengguna.id)
      .order("diajukan_pada", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  let alamat: string | null = null;
  if (usaha.data) {
    const d = usaha.data as Record<string, string | null>;
    if (pengguna.peran === "umkm") {
      const { data: privat } = await db.from("umkm_privat").select("alamat").eq("umkm_id", pengguna.id).maybeSingle();
      alamat = [privat?.alamat, d.kelurahan, d.kecamatan, d.kota].filter(Boolean).join(", ");
    } else {
      alamat = [d.alamat, d.kelurahan, d.kota].filter(Boolean).join(", ");
    }
  }

  return {
    terverifikasiPada: (usaha.data?.terverifikasi_pada as string | null | undefined) ?? null,
    terakhir: terakhir.data
      ? {
          status: terakhir.data.status,
          diajukanPada: terakhir.data.diajukan_pada,
          diputuskanPada: terakhir.data.diputuskan_pada,
          alasanTolak: terakhir.data.alasan_tolak,
        }
      : null,
    noWa: profil.data?.no_wa ?? null,
    alamat,
  };
}
