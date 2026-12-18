// Seeder foto untuk data dummy (seed.sql + seed_ramai.sql).
//
// Mengunggah foto dari supabase/foto-dummy/ ke Storage (bucket produk dan toko) lalu mengisi
// produk.foto_path dan toko.foto_depan_path. Baris dicari lewat nama, jadi jalankan SETELAH
// kedua seed SQL. Aman dijalankan ulang: baris yang sudah punya foto dilewati (pakai --timpa
// untuk mengganti).
//
// Jalankan dari apps/web (kunci rahasia hanya dibaca dari berkas env, tidak dicetak):
//   node --env-file=.env.produksi scripts/foto-dummy.mjs
// Berkas env berisi NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SECRET_KEY milik proyek tujuan.
//
// Sumber foto: Pexels (lisensi Pexels, bebas dipakai). Daftar sumber per berkas ada di docs/ASET.md.

import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const FOLDER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../supabase/foto-dummy");

const PRODUK = {
  "Keripik Tempe": "keripik-tempe.jpg",
  "Rempeyek Kacang": "rempeyek-kacang.jpg",
  "Sambal Bawang Botol": "sambal-bawang.jpg",
  "Sambal Teri Medan": "sambal-teri.jpg",
  "Nastar Keju": "nastar.jpg",
  "Kastengel": "kastengel.jpg",
  "Putri Salju": "putri-salju.jpg",
  "Kopi Susu Gula Aren 250 ml": "kopi-susu.jpg",
  "Cold Brew Hitam 250 ml": "cold-brew.jpg",
  "Keripik Pisang Cokelat": "keripik-pisang-cokelat.jpg",
  "Keripik Pisang Balado": "keripik-pisang-balado.jpg",
  "Jamu Kunyit Asam 250 ml": "jamu-kunyit-asam.jpg",
  "Jamu Beras Kencur 250 ml": "jamu-beras-kencur.jpg",
  "Basreng Pedas Daun Jeruk": "basreng.jpg",
  "Makaroni Pedas": "makaroni-pedas.jpg",
  "Cookies Cokelat Chip": "cookies.jpg",
  "Brownies Kering": "brownies.jpg",
  "Gantungan Kunci Rajut": "gantungan-rajut.jpg",
};

const TOKO = {
  "Kedai Dimas": "kedai-dimas.jpg",
  "Kantin Teknik ISTTS": "kantin-teknik.jpg",
  "Warung Kopi Pojok Gubeng": "warung-kopi.jpg",
  "Oleh-oleh Sari Rasa": "oleh-oleh.jpg",
  "Minimarket Berkah Rungkut": "minimarket.jpg",
  "Koperasi Karyawan Sukolilo": "koperasi.jpg",
  "Kafe Sinar Senja": "kafe-sinar-senja.jpg",
};

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const kunci = process.env.SUPABASE_SECRET_KEY;
if (!url || !kunci) {
  console.error("Isi NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SECRET_KEY di berkas env (lihat docs/DEPLOY.md).");
  process.exit(1);
}
const timpa = process.argv.includes("--timpa");
const db = createClient(url, kunci, { auth: { persistSession: false, autoRefreshToken: false } });

let berhasil = 0;
let dilewati = 0;
let gagal = 0;

// tabel: nama tabel; kolom: kolom foto; pemilik: kolom id pemilik untuk awalan jalur Storage
// (sama dengan unggahan dari aplikasi: "<id pemilik>/<uuid>.jpg").
async function isi({ tabel, kolom, pemilik, bucket, daftar }) {
  for (const [nama, berkas] of Object.entries(daftar)) {
    const { data: baris, error } = await db.from(tabel).select(`id, ${pemilik}, ${kolom}`).eq("nama", nama);
    if (error) { console.error(`✗ ${tabel} "${nama}": ${error.message}`); gagal++; continue; }
    if (!baris?.length) { console.warn(`! ${tabel} "${nama}" tidak ditemukan, jalankan seed SQL dulu.`); gagal++; continue; }

    let isiBerkas;
    try {
      isiBerkas = await readFile(path.join(FOLDER, bucket, berkas));
    } catch {
      console.error(`✗ Berkas ${bucket}/${berkas} tidak ada di supabase/foto-dummy.`); gagal++; continue;
    }

    for (const b of baris) {
      if (b[kolom] && !timpa) { dilewati++; continue; }
      const jalur = `${b[pemilik]}/${randomUUID()}.jpg`;
      const unggah = await db.storage.from(bucket).upload(jalur, isiBerkas, { contentType: "image/jpeg" });
      if (unggah.error) { console.error(`✗ Unggah ${berkas}: ${unggah.error.message}`); gagal++; continue; }
      const simpan = await db.from(tabel).update({ [kolom]: jalur }).eq("id", b.id);
      if (simpan.error) { console.error(`✗ Simpan ${tabel} "${nama}": ${simpan.error.message}`); gagal++; continue; }
      if (b[kolom]) await db.storage.from(bucket).remove([b[kolom]]);
      console.log(`✓ ${tabel} "${nama}"`);
      berhasil++;
    }
  }
}

await isi({ tabel: "produk", kolom: "foto_path", pemilik: "umkm_id", bucket: "produk", daftar: PRODUK });
await isi({ tabel: "toko", kolom: "foto_depan_path", pemilik: "id", bucket: "toko", daftar: TOKO });

console.log(`\nSelesai: ${berhasil} foto terpasang, ${dilewati} dilewati (sudah ada foto), ${gagal} gagal.`);
process.exit(gagal ? 1 : 0);
