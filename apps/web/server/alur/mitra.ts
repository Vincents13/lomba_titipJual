import "server-only";
import { wajibPeran } from "@/server/auth/sesi";
import { buatKlienServer } from "@/server/supabase/server";
import { daftarTagihan } from "@/server/alur/queries";
import { jadwalKemitraan } from "@/server/alur/titip";

// Detail satu hubungan titip untuk halaman Mitra (pengganti kontrak dan chat).
export async function detailMitra(peran: "umkm" | "toko", kemitraanId: string) {
  const pengguna = await wajibPeran(peran);
  const db = await buatKlienServer();
  const { data: m } = await db.from("kemitraan")
    .select("id,status,umkm_id,toko_id,toko_mandiri_id,lama_titip_hari,dibuat_pada,diakhiri_pada,toko(nama,komisi_persen),toko_mandiri(nama,no_wa),umkm(nama_usaha)")
    .eq("id", kemitraanId).maybeSingle();
  if (!m || (peran === "umkm" ? m.umkm_id : m.toko_id) !== pengguna.id) return null;
  const pihakId = peran === "umkm" ? m.toko_id : m.umkm_id;
  const [{ data: item }, tagihan, wa, jadwal] = await Promise.all([
    db.from("surat_titip_item").select("sisa,kedaluwarsa,produk(nama),surat_titip!inner(kemitraan_id)")
      .eq("surat_titip.kemitraan_id", m.id).gt("sisa", 0),
    daftarTagihan(peran),
    pihakId ? db.rpc("nomor_wa", { p_pengguna: pihakId }) : Promise.resolve({ data: m.toko_mandiri?.no_wa ?? null }),
    jadwalKemitraan(db, m.id),
  ]);
  const milik = tagihan.tagihan.filter((t) => t.kemitraanId === m.id);
  const belumLunas = milik.filter((t) => t.status !== "lunas");
  const diRak = (item ?? []).reduce((s, i) => s + i.sisa, 0);
  return {
    id: m.id,
    status: m.status,
    mandiri: m.toko_mandiri_id !== null,
    tokoMandiriId: m.toko_mandiri_id,
    pihak: peran === "umkm" ? m.toko?.nama ?? m.toko_mandiri?.nama ?? "Toko" : m.umkm?.nama_usaha ?? "UMKM",
    pihakId,
    sejak: m.dibuat_pada,
    // Kesepakatan kemitraan ini: komisi dari toko, lama titip dan jadwal bayar dari UMKM.
    syarat: { komisi: m.toko?.komisi_persen ?? null, lamaTitip: m.lama_titip_hari, ...jadwal },
    rak: (item ?? []).map((i) => ({ nama: i.produk?.nama ?? "Produk", sisa: i.sisa, ambil: i.kedaluwarsa })),
    diRak,
    tagihan: milik,
    belumLunas: belumLunas.reduce((s, t) => s + t.total, 0),
    bisaAkhiri: m.status === "aktif" && diRak === 0 && belumLunas.length === 0,
    noWa: (wa.data as string | null) ?? null,
  };
}
