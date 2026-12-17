import "server-only";
import { cache } from "react";
import { wajibAdmin } from "@/server/auth/sesi";
import { buatKlienServer } from "@/server/supabase/server";

type Klien = Awaited<ReturnType<typeof buatKlienServer>>;

export type InfoAkun = {
  id: string;
  nama: string;
  usaha: string;
  peran: "umkm" | "toko" | null;
  noWa: string | null;
};

// Nama orang, nama usaha/toko, peran, dan nomor WA untuk sekumpulan akun.
// Admin boleh membaca semua profil (RLS "profil dibaca pemiliknya atau admin").
export async function infoAkun(db: Klien, ids: string[]): Promise<Map<string, InfoAkun>> {
  const unik = [...new Set(ids.filter(Boolean))];
  if (!unik.length) return new Map();
  const [profil, umkm, toko] = await Promise.all([
    db.from("profiles").select("id, nama, peran, no_wa").in("id", unik),
    db.from("umkm").select("id, nama_usaha").in("id", unik),
    db.from("toko").select("id, nama").in("id", unik),
  ]);
  const usaha = new Map<string, string>([
    ...(umkm.data ?? []).map((u) => [u.id, u.nama_usaha] as const),
    ...(toko.data ?? []).map((t) => [t.id, t.nama] as const),
  ]);
  return new Map(
    (profil.data ?? []).map((p) => [
      p.id,
      { id: p.id, nama: p.nama, usaha: usaha.get(p.id) ?? p.nama, peran: p.peran, noWa: p.no_wa },
    ]),
  );
}

export const TANPA_NAMA = (id: string): InfoAkun => ({ id, nama: "Akun terhapus", usaha: "Akun terhapus", peran: null, noWa: null });

// Jumlah antrean untuk lencana di navigasi admin.
export const antreanAdmin = cache(async () => {
  await wajibAdmin();
  const db = await buatKlienServer();
  const [v, l, b] = await Promise.all([
    db.from("verifikasi_akun").select("id", { count: "exact", head: true }).eq("status", "menunggu"),
    db.from("laporan").select("id", { count: "exact", head: true }).eq("status", "baru"),
    db.from("percakapan_bantuan").select("id", { count: "exact", head: true }).eq("status", "menunggu"),
  ]);
  return { verifikasi: v.count ?? 0, laporan: l.count ?? 0, bantuan: b.count ?? 0 };
});

const KALIMAT_AKSI: Record<string, string> = {
  verifikasi_setuju: "menyetujui verifikasi",
  verifikasi_tolak: "menolak verifikasi",
  verifikasi_cabut: "mencabut lencana",
  laporan_ditindaklanjuti: "menindaklanjuti laporan tentang",
  laporan_diabaikan: "mengabaikan laporan tentang",
  ubah_pengaturan: "mengubah pengaturan",
};

export async function ringkasanAdmin() {
  await wajibAdmin();
  const db = await buatKlienServer();
  const hitung = (tabel: "umkm" | "toko", hanyaTerverifikasi: boolean) => {
    const k = db.from(tabel).select("id", { count: "exact", head: true });
    return hanyaTerverifikasi ? k.not("terverifikasi_pada", "is", null) : k;
  };
  const [umkm, umkmV, toko, tokoV, log] = await Promise.all([
    hitung("umkm", false),
    hitung("umkm", true),
    hitung("toko", false),
    hitung("toko", true),
    db.from("log_admin").select("id, admin_id, aksi, sasaran, dibuat_pada").order("id", { ascending: false }).limit(15),
  ]);
  const baris = log.data ?? [];
  const akun = await infoAkun(db, [
    ...baris.map((b) => b.admin_id ?? ""),
    ...baris.filter((b) => b.aksi !== "ubah_pengaturan").map((b) => b.sasaran ?? ""),
  ]);
  return {
    umkm: { total: umkm.count ?? 0, terverifikasi: umkmV.count ?? 0 },
    toko: { total: toko.count ?? 0, terverifikasi: tokoV.count ?? 0 },
    log: baris.map((b) => ({
      id: b.id,
      waktu: b.dibuat_pada,
      admin: b.admin_id ? (akun.get(b.admin_id)?.nama ?? "Admin") : "Admin",
      kalimat: KALIMAT_AKSI[b.aksi] ?? b.aksi,
      sasaran:
        b.aksi === "ubah_pengaturan"
          ? (b.sasaran ?? "")
          : b.sasaran
            ? (akun.get(b.sasaran)?.usaha ?? "akun terhapus")
            : "",
      jenisSasaran: b.aksi === "ubah_pengaturan" ? ("pengaturan" as const) : ("akun" as const),
    })),
  };
}

export async function antreanVerifikasi() {
  await wajibAdmin();
  const db = await buatKlienServer();
  const [menunggu, riwayat, umkmV, tokoV] = await Promise.all([
    db.from("verifikasi_akun")
      .select("id, pengguna_id, ktp_path, no_wa, alamat, nik, nama_ktp, diajukan_pada")
      .eq("status", "menunggu")
      .order("diajukan_pada"),
    db.from("verifikasi_akun")
      .select("id, pengguna_id, status, diputuskan_pada, alasan_tolak")
      .neq("status", "menunggu")
      .order("diputuskan_pada", { ascending: false })
      .limit(20),
    db.from("umkm").select("id, terverifikasi_pada").not("terverifikasi_pada", "is", null),
    db.from("toko").select("id, terverifikasi_pada").not("terverifikasi_pada", "is", null),
  ]);
  if (menunggu.error || riwayat.error) throw new Error("Antrean verifikasi gagal dimuat.");

  // Foto KTP dibuka lewat URL bertanda tangan yang berlaku 10 menit; bucket-nya privat.
  const jalur = (menunggu.data ?? []).flatMap((v) => (v.ktp_path ? [v.ktp_path] : []));
  const urlFoto = new Map<string, string>();
  if (jalur.length) {
    const { data } = await db.storage.from("ktp").createSignedUrls(jalur, 600);
    for (const d of data ?? []) if (d.path && d.signedUrl) urlFoto.set(d.path, d.signedUrl);
  }

  const terverifikasi = [...(umkmV.data ?? []), ...(tokoV.data ?? [])];
  const akun = await infoAkun(db, [
    ...(menunggu.data ?? []).map((v) => v.pengguna_id),
    ...(riwayat.data ?? []).map((v) => v.pengguna_id),
    ...terverifikasi.map((t) => t.id),
  ]);
  const info = (id: string) => akun.get(id) ?? TANPA_NAMA(id);

  return {
    menunggu: (menunggu.data ?? []).map((v) => ({
      id: v.id,
      akun: info(v.pengguna_id),
      noWa: v.no_wa,
      alamat: v.alamat,
      nik: v.nik,
      namaKtp: v.nama_ktp,
      diajukanPada: v.diajukan_pada,
      urlKtp: v.ktp_path ? (urlFoto.get(v.ktp_path) ?? null) : null,
    })),
    riwayat: (riwayat.data ?? []).map((v) => ({
      id: v.id,
      akun: info(v.pengguna_id),
      status: v.status,
      diputuskanPada: v.diputuskan_pada,
      alasanTolak: v.alasan_tolak,
    })),
    terverifikasi: terverifikasi
      .map((t) => ({ akun: info(t.id), sejak: t.terverifikasi_pada as string }))
      .sort((a, b) => a.akun.usaha.localeCompare(b.akun.usaha, "id")),
  };
}

export async function antreanLaporan() {
  await wajibAdmin();
  const db = await buatKlienServer();
  const kolom = "id, pelapor_id, terlapor_id, alasan, catatan, status, dibuat_pada, ditangani_pada, catatan_admin";
  const [baru, selesai] = await Promise.all([
    db.from("laporan").select(kolom).eq("status", "baru").order("dibuat_pada"),
    db.from("laporan").select(kolom).neq("status", "baru").order("ditangani_pada", { ascending: false }).limit(20),
  ]);
  if (baru.error || selesai.error) throw new Error("Laporan gagal dimuat.");
  const semua = [...(baru.data ?? []), ...(selesai.data ?? [])];
  const akun = await infoAkun(db, semua.flatMap((l) => [l.pelapor_id, l.terlapor_id]));
  // Jumlah laporan terbuka per terlapor, agar admin melihat bila satu profil dilaporkan banyak orang.
  const jumlahTerbuka = new Map<string, number>();
  for (const l of baru.data ?? []) jumlahTerbuka.set(l.terlapor_id, (jumlahTerbuka.get(l.terlapor_id) ?? 0) + 1);
  const peta = (l: (typeof semua)[number]) => ({
    id: l.id,
    pelapor: akun.get(l.pelapor_id) ?? TANPA_NAMA(l.pelapor_id),
    terlapor: akun.get(l.terlapor_id) ?? TANPA_NAMA(l.terlapor_id),
    alasan: l.alasan,
    catatan: l.catatan,
    status: l.status,
    dibuatPada: l.dibuat_pada,
    ditanganiPada: l.ditangani_pada,
    catatanAdmin: l.catatan_admin,
    laporanTerbukaLain: (jumlahTerbuka.get(l.terlapor_id) ?? 1) - 1,
  });
  return { baru: (baru.data ?? []).map(peta), selesai: (selesai.data ?? []).map(peta) };
}

export async function daftarPengaturan() {
  await wajibAdmin();
  const db = await buatKlienServer();
  const { data, error } = await db.from("pengaturan").select("kunci, nilai, keterangan, diubah_pada");
  if (error) throw new Error("Pengaturan gagal dimuat.");
  return new Map((data ?? []).map((p) => [p.kunci, p]));
}
