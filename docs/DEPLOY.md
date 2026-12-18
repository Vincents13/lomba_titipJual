# Deploy TitipJual (Supabase + Vercel)

Panduan ini untuk deploy pertama ke produksi: database di Supabase (region Singapura) dan web di Vercel (region `sin1`, diatur oleh `apps/web/vercel.json`). Jalankan perintah dari root repo kecuali disebut lain. Perkiraan waktu: 30–45 menit.

Yang dibutuhkan:
- Akun GitHub dengan repo ini sudah di-push (branch yang akan dideploy).
- Akun Supabase dan akun Vercel. Keduanya bisa masuk dengan GitHub.
- Node 22.13 atau lebih baru di laptop (`node -v`).

## 1. Buat proyek Supabase

1. Buka dashboard Supabase, lalu pilih **New project**.
2. Isi nama `titipjual` dan **Region: Southeast Asia (Singapore)**. Buat kata sandi database yang kuat lalu simpan di pengelola kata sandi (dibutuhkan di langkah 2).
3. Tunggu proyek selesai dibuat (sekitar 2 menit).
4. Catat **Project ref**, yaitu bagian acak di alamat dashboard, misalnya `abcdxyz` dari `https://supabase.com/dashboard/project/abcdxyz`.

## 2. Terapkan migrasi database

```powershell
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push --remote
```

- `login` membuka browser untuk masuk ke Supabase.
- `link` meminta kata sandi database dari langkah 1.
- `--remote` wajib: tanpa opsi ini, CLI mengarah ke Supabase lokal bila sedang menyala (output-nya `Target: local stack`). Pastikan baris `Target:` menyebut nama proyek cloud.
- `db push` menerapkan semua berkas di `supabase/migrations/` ke database cloud: tabel, RLS, fungsi, bucket Storage, dan job harian (pg_cron).

**Tanda berhasil:** pesan `Finished supabase db push.` muncul. Di dashboard, menu **Table Editor** menampilkan tabel `produk`, `toko`, `nota`, dan tabel lainnya.

Jangan tambahkan `--include-seed`. Opsi itu ikut menjalankan `seed_e2e.sql`, yang berisi akun tes dan admin lokal dengan kata sandi publik.

## 3. Isi data dummy (SQL)

1. Buka **SQL Editor** di dashboard Supabase.
2. Buka `supabase/seed.sql`, salin seluruh isinya ke editor, lalu tekan **Run**. Berkas ini membuat akun demo Bu Sri dan Kedai Dimas.
3. Buat query baru. Salin seluruh isi `supabase/seed_ramai.sql`, lalu tekan **Run**. Berkas ini membuat 8 UMKM, 6 toko, dan riwayat titipan sekitar 7 minggu ke belakang dari hari ini.

**Tanda berhasil:** tidak ada pesan error merah. Jalankan query ini untuk mengecek jumlah data:

```sql
select (select count(*) from public.produk) as produk,
       (select count(*) from public.toko) as toko,
       (select count(*) from public.nota) as nota;
```

Hasil yang diharapkan: sekitar 18 produk, 7 toko, dan puluhan nota.

Kedua berkas aman dijalankan ulang, karena akan dilewati bila akunnya sudah ada. Jalankan berurutan: `seed.sql` dulu, baru `seed_ramai.sql`.

## 4. Isi foto data dummy

Foto ada di `supabase/foto-dummy/` (18 foto produk dan 7 foto toko, dari Pexels; sumbernya tercatat di [ASET.md](ASET.md)).

1. Di dashboard Supabase, buka **Project Settings → API Keys**. Salin **Project URL** dan kunci **Secret** (`sb_secret_…`).
2. Buat berkas `apps/web/.env.produksi`. Berkas ini sudah diabaikan Git, jadi jangan di-commit.

   ```
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   SUPABASE_SECRET_KEY=sb_secret_...
   ```

3. Jalankan dari `apps/web`:

   ```powershell
   cd apps/web
   node --env-file=.env.produksi scripts/foto-dummy.mjs
   ```

**Tanda berhasil:** muncul baris `✓ produk "..."` dan `✓ toko "..."`, lalu ringkasan `Selesai: 25 foto terpasang, 0 dilewati, 0 gagal.` Skrip aman dijalankan ulang: baris yang sudah punya foto dilewati. Untuk mengganti foto yang sudah ada, tambahkan `--timpa`.

## 5. Atur Authentication di Supabase

Buka **Authentication** di dashboard:

1. **URL Configuration**
   - **Site URL:** alamat Vercel dari langkah 6, misalnya `https://titipjual.vercel.app`. Isi sementara dengan alamat itu, lalu periksa lagi setelah deploy.
   - **Redirect URLs:** tambahkan `https://<domain-vercel>/auth/konfirmasi**`. Tanda `**` diperlukan agar tautan lupa sandi (`/auth/konfirmasi?lanjut=/atur-sandi`) juga diizinkan.
2. **Sign In / Providers → Email**
   - **Rekomendasi untuk lomba: matikan "Confirm email".** Tanpa SMTP sendiri, Supabase hanya mengirim email ke anggota tim proyek. Juri yang mendaftar akun baru tidak akan menerima email konfirmasi dan tidak bisa masuk. Bila dimatikan, pendaftar langsung masuk ke Pilih peran (perilakunya sama dengan lokal).
   - **Minimum password length:** 8, dan **Password requirements:** huruf dan angka. Pengaturan ini sama dengan `supabase/config.toml`.
   - Nyalakan **Secure password change**.
3. **Emails → Templates** (dipakai bila konfirmasi email atau lupa sandi aktif): salin isi `supabase/templates/konfirmasi.html` ke template **Confirm signup** dan `supabase/templates/atur-ulang-sandi.html` ke **Reset password**.

Catatan: **Lupa sandi** juga mengirim email. Tanpa SMTP sendiri, fitur ini hanya berfungsi untuk email anggota tim. Akun demo tidak membutuhkannya.

## 6. Deploy web ke Vercel

1. Di Vercel, pilih **Add New → Project**, lalu impor repo GitHub ini.
2. **Root Directory:** `apps/web`. Framework terdeteksi otomatis sebagai Next.js.
3. **Environment Variables** (untuk Production):

   | Nama | Isi |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL dari Supabase |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Kunci **Publishable** (`sb_publishable_…`) |
   | `SUPABASE_SECRET_KEY` | Kunci **Secret** (`sb_secret_…`). Hanya untuk server; dipakai mode demo, tautan nota, dan panel admin |
   | `NEXT_PUBLIC_SITE_URL` | Alamat situs, misalnya `https://titipjual.vercel.app`, tanpa garis miring di akhir |

4. Tekan **Deploy** dan tunggu build selesai (sekitar 2–4 menit).
5. Bila domain akhir berbeda dari tebakan di langkah 5, perbarui `NEXT_PUBLIC_SITE_URL` di Vercel (**Settings → Environment Variables**), lalu **Redeploy**. Perbarui juga Site URL dan Redirect URLs di Supabase.

Bila build gagal saat `npm install` karena repo ini monorepo npm workspaces, buka **Settings → Build and Deployment** dan isi **Install Command** dengan `cd ../.. && npm ci`, lalu redeploy.

## 7. Buat akun admin produksi

Akun admin lokal tidak ikut ke produksi.

1. Buka situs produksi, lalu daftar dengan email pribadi tim (bukan email akun demo).
2. Di SQL Editor Supabase, jalankan query berikut dengan email itu:

   ```sql
   update public.profiles set is_admin = true
    where id = (select id from auth.users where email = 'email-admin@contoh.com');
   ```

3. Keluar lalu masuk lagi. Halaman `/admin` sekarang bisa dibuka untuk verifikasi akun, laporan, chat CS, dan pengaturan.

### Akun admin untuk juri

Keputusan pemilik 18 Des 2026: juri mendapat akun admin sendiri yang ditulis di README. Jalankan isi `supabase/admin_juri.sql` di SQL Editor. Query cek di akhir berkas harus menampilkan `admin.juri@titipjual.test` dengan `is_admin = true`. Karena kredensialnya publik, hapus akun ini atau ganti kata sandinya setelah penjurian.

## 8. Uji cepat setelah deploy

Kerjakan di browser (lebih baik jendela penyamaran):

- [ ] Halaman awal dan Jelajah terbuka. Kartu produk dan toko menampilkan foto.
- [ ] Masuk dengan akun demo UMKM `demo.umkm@titipjual.test`. Kata sandinya ada di `supabase/seed.sql` dan berkas pengumpulan.
- [ ] Beranda UMKM menampilkan agenda dan toko titipan. Tombol **Lihat sebagai Toko: Kedai Dimas** berpindah peran.
- [ ] Peta di Cari toko menampilkan pin.
- [ ] Laporan dan Unduh PDF terbuka.
- [ ] Daftar akun baru berhasil dan langsung masuk ke Pilih peran (bila konfirmasi email dimatikan).
- [ ] Akun admin bisa membuka `/admin`.
- [ ] Buka situs di HP lewat data seluler dan pastikan halaman tetap cepat dimuat.

## Masalah yang sering muncul

| Gejala | Penyebab dan solusi |
| --- | --- |
| Halaman error 500 setelah deploy | Environment variable di Vercel kurang atau salah ketik. Periksa keempatnya, lalu Redeploy. |
| Mode demo gagal berganti peran | `SUPABASE_SECRET_KEY` belum diisi di Vercel. |
| Foto tidak tampil | Skrip foto belum dijalankan, atau dijalankan sebelum seed SQL. Jalankan langkah 4 lagi. |
| Daftar akun "mengirim tautan konfirmasi" tetapi email tidak datang | "Confirm email" masih menyala (lihat langkah 5). |
| Tautan di email mengarah ke localhost | Site URL di Supabase atau `NEXT_PUBLIC_SITE_URL` di Vercel belum diganti. |
