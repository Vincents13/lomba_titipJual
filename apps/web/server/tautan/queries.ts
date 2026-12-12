import "server-only";
import { cache } from "react";
import { normalkanNoWa } from "@/lib/format/wa";
import { keTanggalWib, statusTampil, type StatusNota } from "@/lib/nota";
import { Constants } from "@/lib/supabase/database.types";
import type { DataStruk } from "@/components/nota/struk-nota";
import { wajibPeran } from "@/server/auth/sesi";
import { buatKlienAdmin } from "@/server/supabase/admin";
import { buatKlienServer } from "@/server/supabase/server";

// Tautan nota WA. Klien admin (kunci rahasia) hanya dipakai di file server-only ini dan di
// server/tautan/rpc.ts, dan hanya setelah token atau kepemilikan nota diperiksa.

const POLA_TOKEN = /^[0-9a-f]{48}$/;

export function adalahToken(nilai: unknown): nilai is string {
  return typeof nilai === "string" && POLA_TOKEN.test(nilai);
}

// ---------------------------------------------------------------------------
// Halaman publik /n/[token]
// ---------------------------------------------------------------------------

export type NotaTautan = DataStruk & {
  status: StatusNota;
  tokoTerdaftar: boolean;
  tokoMandiriId: string | null;
  sudahDiklaim: boolean;
};

function teks(nilai: unknown): string | null {
  return typeof nilai === "string" ? nilai : null;
}
function angka(nilai: unknown): number | null {
  return typeof nilai === "number" && Number.isFinite(nilai) ? nilai : null;
}
function adalahStatus(nilai: unknown): nilai is StatusNota {
  return typeof nilai === "string" && (Constants.public.Enums.status_nota as readonly string[]).includes(nilai);
}
function objek(nilai: unknown): Record<string, unknown> | null {
  return typeof nilai === "object" && nilai !== null && !Array.isArray(nilai) ? (nilai as Record<string, unknown>) : null;
}

// Ubah jsonb lihat_tautan_nota ke bentuk struk. Bentuk yang tidak terduga dianggap tidak berlaku.
function uraiNota(data: unknown): NotaTautan | null {
  const d = objek(data);
  if (!d) return null;
  const nomor = teks(d.nomor);
  const status = d.status;
  const versi = angka(d.versi_berlaku);
  const total = angka(d.total_tagihan);
  const dihitungPada = teks(d.dihitung_pada);
  const namaUmkm = teks(d.nama_umkm);
  const namaToko = teks(d.nama_toko);
  if (!nomor || !adalahStatus(status) || versi === null || total === null || !dihitungPada || !namaUmkm || !namaToko) {
    return null;
  }
  const jatuhTempo = teks(d.jatuh_tempo);
  const barisMentah = Array.isArray(d.baris) ? d.baris : [];
  const baris: DataStruk["baris"] = [];
  for (const [i, x] of barisMentah.entries()) {
    const b = objek(x);
    const nama = teks(b?.nama);
    const nilai = ["dititip", "sisa_akhir", "retur", "ditarik", "laku", "harga_jual", "harga_setor"].map((k) =>
      angka(b?.[k]),
    );
    if (!b || !nama || nilai.some((v) => v === null)) return null;
    const [dititip, sisa, retur, ditarik, terjual, hargaJual, hargaSetor] = nilai as number[];
    baris.push({
      // Halaman tautan tidak menerima id produk; kunci cukup unik di dalam nota ini.
      produkId: `${i}`,
      nama,
      satuan: teks(b.satuan) ?? "unit",
      hargaJual,
      hargaSetor,
      dititip,
      sisa,
      retur,
      ditarik,
      terjual,
      subtotal: angka(b.subtotal) ?? terjual * hargaSetor,
    });
  }

  return {
    nomor,
    status,
    statusTampil: statusTampil(status, jatuhTempo, keTanggalWib(new Date())),
    versi,
    total,
    dihitungPada,
    jatuhTempo,
    namaUmkm,
    namaToko,
    baris,
    lunasPada: null,
    statusLokasi: null,
    catatan: null,
    tokoTerdaftar: d.toko_terdaftar === true,
    tokoMandiriId: teks(d.toko_mandiri_id),
    sudahDiklaim: d.sudah_diklaim === true,
  };
}

// null untuk semua kasus tautan tidak berlaku (bentuk salah, dicabut, kedaluwarsa, lunas, galat).
// cache: generateMetadata dan halaman memakai satu panggilan per permintaan.
export const lihatTautan = cache(async (token: string): Promise<NotaTautan | null> => {
  if (!adalahToken(token)) return null;
  const { data, error } = await buatKlienAdmin().rpc("lihat_tautan_nota", { p_token: token });
  if (error) return null;
  return uraiNota(data);
});

// ---------------------------------------------------------------------------
// Bagikan tautan di detail nota UMKM
// ---------------------------------------------------------------------------

export type InfoBagikan = {
  tokoTerdaftar: boolean;
  noWa: string | null;
  tautanAktif: { dibuatPada: string; kedaluwarsaPada: string } | null;
};

// Kepemilikan nota diperiksa dengan sesi UMKM lebih dulu; baru setelah itu klien admin membaca
// waktu tautan aktif (tanpa token_hash) dan nomor WA profil toko terdaftar (profiles hanya
// dapat dibaca pemiliknya). null bila nota bukan milik UMKM ini.
export async function ambilInfoBagikan(notaId: string): Promise<InfoBagikan | null> {
  const pengguna = await wajibPeran("umkm");
  const db = await buatKlienServer();
  const { data: n } = await db
    .from("nota")
    .select("id, kemitraan:kemitraan!nota_kemitraan_id_fkey(umkm_id, toko_id, mandiri:toko_mandiri!kemitraan_toko_mandiri_id_fkey(no_wa))")
    .eq("id", notaId)
    .maybeSingle();
  const k = n?.kemitraan;
  if (!n || !k || k.umkm_id !== pengguna.id) return null;

  const admin = buatKlienAdmin();
  const [tautan, profil] = await Promise.all([
    admin
      .from("nota_tautan")
      .select("dibuat_pada, kedaluwarsa_pada")
      .eq("nota_id", n.id)
      .is("dicabut_pada", null)
      .gt("kedaluwarsa_pada", new Date().toISOString())
      .lt("percobaan_gagal", 10)
      .order("dibuat_pada", { ascending: false })
      .limit(1)
      .maybeSingle(),
    k.toko_id ? admin.from("profiles").select("no_wa").eq("id", k.toko_id).maybeSingle() : null,
  ]);

  return {
    tokoTerdaftar: k.toko_id !== null,
    noWa: normalkanNoWa(k.toko_id ? profil?.data?.no_wa : k.mandiri?.no_wa),
    tautanAktif: tautan.data
      ? { dibuatPada: tautan.data.dibuat_pada, kedaluwarsaPada: tautan.data.kedaluwarsa_pada }
      : null,
  };
}

// ---------------------------------------------------------------------------
// Klaim profil toko mandiri
// ---------------------------------------------------------------------------

// Apakah toko mandiri ini diklaim oleh pengguna tertentu. Id toko pengklaim hanya dibandingkan
// di server dan tidak pernah dikirim ke browser. Dipanggil setelah lihatTautan berhasil.
export async function diklaimOleh(tokoMandiriId: string, penggunaId: string): Promise<boolean> {
  const { data } = await buatKlienAdmin()
    .from("toko_mandiri")
    .select("diklaim_toko_id")
    .eq("id", tokoMandiriId)
    .maybeSingle();
  return data?.diklaim_toko_id === penggunaId;
}
