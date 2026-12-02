# TitipJual

Aplikasi konsinyasi makanan dan minuman untuk UMKM dan toko. Mulai dari [PRD](docs/PRD.md) untuk alur bisnis, [struktur folder](docs/ARSITEKTUR.md#struktur-folder) untuk penempatan kode frontend, backend, dan database, dan [AGENTS.md](AGENTS.md) untuk panduan kerja agen.

## Status awal

Repo berisi npm workspace, aplikasi Next.js App Router dengan TypeScript dan Tailwind CSS, halaman penanda sementara, serta konfigurasi Supabase lokal. Desain layar menunggu prototipe dari pemilik. Integrasi Auth, skema database, RLS, seed, akun demo, dan pengujian fitur merupakan pekerjaan tahap berikutnya.

## Menjalankan web di Windows

Jalankan dari direktori utama repo yang berisi `package.json` dan folder `apps`. Gunakan Node.js 24 dan npm. Halaman awal bisa dibuka tanpa akun, Docker, atau variabel Supabase.

```powershell
npm ci
npm run dev
```

Perintah pertama memasang dependensi sesuai `package-lock.json` di root. Perintah kedua menyalakan server lokal. Buka alamat yang dicetak terminal (biasanya http://localhost:3000). Halaman awal menampilkan judul **TitipJual**. Tekan Ctrl+C untuk menghentikannya.

Untuk memeriksa tipe dan build produksi, hentikan server dev lalu jalankan dari root:

```powershell
npm run typecheck
npm run build
npm run start
```

Typecheck dan build diharapkan selesai dengan kode keluar 0. Perintah terakhir menyajikan hasil build secara lokal.

## Supabase lokal saat mulai mengerjakan database

Konfigurasi awal ada di `supabase/config.toml`. Saat mulai tahap database, nyalakan Docker Desktop dan jalankan dari root:

```powershell
npx supabase start
npx supabase status
```

CLI akan mengunduh image pada penggunaan pertama. Status menampilkan alamat API lokal dan kredensial lokal. Untuk integrasi web, salin contoh konfigurasi berikut, lalu isi URL dan publishable key dari proyek yang sama. Simpan file ini hanya di mesin sendiri.

```powershell
Copy-Item apps/web/.env.example apps/web/.env.local
```

### Alur migrasi untuk tahap berikutnya

Saat siap menulis skema pertama, buat satu file migrasi dari root:

```powershell
npx supabase migration new skema_awal
```

Isi file SQL yang dibuat di `supabase/migrations/`. Bila agen atau anggota tim sudah menyediakan file migrasi untuk perubahan tersebut, langsung gunakan langkah penerapan berikut. Dengan Supabase lokal aktif, perintah ini menerapkan migrasi tertunda pada database lokal dan menampilkan statusnya:

```powershell
npx supabase migration up --local
npx supabase migration list --local
```

Periksa bahwa versi migrasi yang diinginkan sudah tercatat. Untuk menghentikan layanan lokal ketika selesai:

```powershell
npx supabase stop
```
