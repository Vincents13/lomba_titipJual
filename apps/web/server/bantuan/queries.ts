import "server-only";
import { infoAkun, TANPA_NAMA } from "@/server/admin/queries";
import { wajibAdmin, wajibMasuk } from "@/server/auth/sesi";
import { buatKlienServer } from "@/server/supabase/server";
import { adalahStatus, adalahTopik, type StatusBantuan, type TopikBantuan } from "@/lib/bantuan/layanan";

// Angka aturan yang dijelaskan di Pusat bantuan, dibaca dari tabel pengaturan (bisa diubah admin)
// supaya penjelasan selalu sama dengan perhitungan database.
export async function aturanUntukBantuan() {
  const db = await buatKlienServer();
  const { data } = await db.from("pengaturan").select("kunci,nilai").in("kunci", [
    "label_omzet_maks", "label_toko_aktif_kurang_dari", "label_syarat_minimal", "label_masa_hari", "toko_aktif_hari",
    "lunas_otomatis_hari", "tautan_nota_berlaku_hari", "gps_radius_m",
  ]);
  const peta = new Map((data ?? []).map((r) => [r.kunci, Number(r.nilai)]));
  const angka = (k: string, bawaan: number) => {
    const n = peta.get(k);
    return n !== undefined && Number.isFinite(n) ? n : bawaan;
  };
  return {
    omzetMaks: angka("label_omzet_maks", 25_000_000),
    tokoAktifKurangDari: angka("label_toko_aktif_kurang_dari", 5),
    syaratMinimal: angka("label_syarat_minimal", 2),
    masaLabel: angka("label_masa_hari", 90),
    tokoAktifHari: angka("toko_aktif_hari", 30),
    lunasOtomatis: angka("lunas_otomatis_hari", 7),
    tautanBerlaku: angka("tautan_nota_berlaku_hari", 30),
    radiusGps: angka("gps_radius_m", 200),
  };
}

export type PesanBantuan = {
  id: string; dariAdmin: boolean; isi: string; dibuatPada: string; dibaca: boolean;
  lampiran: { url: string; jenis: "gambar" | "video" } | null;
};

export type RingkasPercakapan = {
  id: string;
  topik: TopikBantuan;
  status: StatusBantuan;
  diubahPada: string;
  isiTerakhir: string;
  dariAdminTerakhir: boolean;
  belum: number;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Db = Awaited<ReturnType<typeof buatKlienServer>>;

// Ringkasan percakapan + pesan terakhir + jumlah belum dibaca oleh pihak `pembaca`.
async function ringkas(db: Db, baris: { id: string; topik: string; status: string; diubah_pada: string }[], pembaca: "pengguna" | "admin") {
  const ids = baris.map((b) => b.id);
  if (ids.length === 0) return new Map<string, RingkasPercakapan>();
  const { data } = await db.from("pesan_bantuan").select("percakapan_id,dari_admin,isi,lampiran_jenis,dibuat_pada,dibaca_pada")
    .in("percakapan_id", ids).order("dibuat_pada", { ascending: false }).limit(2000);
  const hasil = new Map<string, RingkasPercakapan>();
  for (const b of baris) {
    hasil.set(b.id, {
      id: b.id, topik: adalahTopik(b.topik) ? b.topik : "lainnya", status: adalahStatus(b.status) ? b.status : "menunggu",
      diubahPada: b.diubah_pada, isiTerakhir: "", dariAdminTerakhir: false, belum: 0,
    });
  }
  for (const p of data ?? []) {
    const r = hasil.get(p.percakapan_id);
    if (!r) continue;
    if (!r.isiTerakhir) {
      r.isiTerakhir = p.isi || (p.lampiran_jenis === "video" ? "Video" : p.lampiran_jenis === "gambar" ? "Foto" : "");
      r.dariAdminTerakhir = p.dari_admin;
    }
    const dariLawan = pembaca === "pengguna" ? p.dari_admin : !p.dari_admin;
    if (dariLawan && !p.dibaca_pada) r.belum += 1;
  }
  return hasil;
}

// Daftar pertanyaan milik pengguna yang masuk ("Pertanyaanku"), terbaru dulu.
export async function pertanyaanSaya(status?: StatusBantuan): Promise<RingkasPercakapan[]> {
  const pengguna = await wajibMasuk();
  const db = await buatKlienServer();
  let q = db.from("percakapan_bantuan").select("id,topik,status,diubah_pada").eq("pengguna_id", pengguna.id)
    .order("diubah_pada", { ascending: false }).limit(100);
  if (status) q = q.eq("status", status);
  const { data, error } = await q;
  if (error) throw new Error("Pertanyaan gagal dimuat.");
  const r = await ringkas(db, data ?? [], "pengguna");
  return (data ?? []).map((b) => r.get(b.id)!);
}

// Satu percakapan beserta pesannya. Pemilik: balasan CS ditandai dibaca. Admin: pesan pengguna ditandai dibaca.
export async function bukaPercakapan(id: string, sebagai: "pengguna" | "admin") {
  if (!UUID.test(id)) return null;
  if (sebagai === "admin") await wajibAdmin(); else await wajibMasuk();
  const db = await buatKlienServer();
  const { data: c } = await db.from("percakapan_bantuan").select("id,pengguna_id,topik,status,dibuat_pada,selesai_pada").eq("id", id).maybeSingle();
  if (!c) return null;
  const { data, error } = await db.from("pesan_bantuan").select("id,dari_admin,isi,lampiran_path,lampiran_jenis,dibuat_pada,dibaca_pada")
    .eq("percakapan_id", id).order("dibuat_pada", { ascending: false }).limit(300);
  if (error) throw new Error("Percakapan gagal dimuat.");
  const adaBelum = (data ?? []).some((p) => (sebagai === "admin" ? !p.dari_admin : p.dari_admin) && !p.dibaca_pada);
  if (adaBelum) await db.rpc("baca_pesan_bantuan", { p_percakapan_id: id });
  // URL bertanda tangan untuk lampiran (RLS storage memastikan hanya pemilik percakapan dan admin).
  const jalur = (data ?? []).flatMap((p) => (p.lampiran_path ? [p.lampiran_path] : []));
  const url = new Map<string, string>();
  if (jalur.length > 0) {
    const { data: tanda } = await db.storage.from("lampiran-bantuan").createSignedUrls(jalur, 3600);
    for (const t of tanda ?? []) if (t.path && t.signedUrl) url.set(t.path, t.signedUrl);
  }
  const akun = sebagai === "admin" ? (await infoAkun(db, [c.pengguna_id])).get(c.pengguna_id) ?? TANPA_NAMA(c.pengguna_id) : null;
  return {
    id: c.id,
    topik: adalahTopik(c.topik) ? c.topik : ("lainnya" as TopikBantuan),
    status: adalahStatus(c.status) ? c.status : ("menunggu" as StatusBantuan),
    dibuatPada: c.dibuat_pada,
    akun,
    pesan: (data ?? []).reverse().map((p): PesanBantuan => {
      const u = p.lampiran_path ? url.get(p.lampiran_path) : undefined;
      const jenis = p.lampiran_jenis === "video" ? "video" : "gambar";
      return { id: p.id, dariAdmin: p.dari_admin, isi: p.isi, dibuatPada: p.dibuat_pada, dibaca: !!p.dibaca_pada,
        lampiran: u ? { url: u, jenis } : null };
    }),
  };
}

// Kotak masuk admin: semua percakapan, yang menunggu CS paling atas.
export async function daftarPercakapan(status?: StatusBantuan) {
  await wajibAdmin();
  const db = await buatKlienServer();
  let q = db.from("percakapan_bantuan").select("id,pengguna_id,topik,status,diubah_pada")
    .order("diubah_pada", { ascending: false }).limit(300);
  if (status) q = q.eq("status", status);
  const { data, error } = await q;
  if (error) throw new Error("Percakapan gagal dimuat.");
  const [r, akun] = await Promise.all([ringkas(db, data ?? [], "admin"), infoAkun(db, [...new Set((data ?? []).map((b) => b.pengguna_id))])]);
  const urutan: Record<StatusBantuan, number> = { menunggu: 0, dibalas: 1, selesai: 2 };
  return (data ?? [])
    .map((b) => ({ ...r.get(b.id)!, akun: akun.get(b.pengguna_id) ?? TANPA_NAMA(b.pengguna_id) }))
    .sort((a, b) => urutan[a.status] - urutan[b.status] || b.diubahPada.localeCompare(a.diubahPada));
}
