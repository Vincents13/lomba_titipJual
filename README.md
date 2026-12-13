# TitipJual

Aplikasi konsinyasi makanan dan minuman untuk UMKM dan toko. Mulai dari [PRD](docs/PRD.md) untuk alur bisnis, [struktur folder](docs/ARSITEKTUR.md#struktur-folder) untuk penempatan kode frontend, backend, dan database, dan [AGENTS.md](AGENTS.md) untuk panduan kerja agen. Jadwal pengerjaan ada di [TIMELINE](docs/TIMELINE.pdf), dan sumber aset pihak luar di [ASET](docs/ASET.md).

## Status

Repo berisi npm workspace dan aplikasi Next.js App Router dengan TypeScript dan Tailwind CSS. Isinya sejauh ini:

- **Skema awal database:** migrasi di `supabase/migrations/` untuk akun, katalog, kemitraan dan kontrak berversi, chat, surat titip, nota berversi, pembayaran, tautan nota, notifikasi, pengaturan, label, dan Storage. Semua tabel memakai RLS.
- **Tes database:** tes pgTAP untuk trigger profil, peran, RLS, profil awal, serta kemitraan dan kontrak di `supabase/tests/database/`.
- **Alur auth dan profil awal:** sesuai prototipe Figma dan mobile-first. Isinya daftar, masuk, lupa sandi, atur sandi baru, pilih peran, profil awal UMKM (profil dan produk pertama), profil awal toko, dan keluar. `proxy.ts` menyegarkan sesi dan menjaga area login. Rincian keamanan ada di [ARSITEKTUR](docs/ARSITEKTUR.md#penulisan-data-dan-akses).
- **Kemitraan dan kontrak berversi:** UMKM mengajukan titip dengan harga per produk, jatuh tempo, dan aturan retur. Toko maupun UMKM bisa menyetujui, menolak, atau mengusulkan versi baru, dan kemitraan bisa dibatalkan atau diakhiri sesuai aturan PRD. Daftar dan detail tersedia di `/umkm/kemitraan` dan `/toko/pengajuan`. Chat di halaman detail tersambung Realtime: pesan pihak lain muncul tanpa memuat ulang, dan penerima mendapat notifikasi.
- **Notifikasi:** lonceng di kepala aplikasi menampilkan jumlah belum dibaca dan bertambah langsung lewat Realtime. `/umkm/notifikasi` dan `/toko/notifikasi` berisi daftar notifikasi; membuka satu notifikasi menandainya dibaca lalu membawa ke halamannya, dan ada tombol **Tandai semua dibaca**.
- **Job harian (pg_cron, 07.00 WIB):** pengingat setoran H-1 ke toko, notifikasi terlambat H+1 ke toko dan UMKM, pengingat hari ke-3 dan ke-6 lalu lunas otomatis hari ke-7 setelah toko menandai bayar, peringatan kedaluwarsa 2 hari sebelumnya, dan perawatan label Sedang Merintis. Diuji dengan tanggal simulasi di `supabase/tests/database/007_job_harian.test.sql`; halaman nota dan RPC bayar masih di jalur nota.
- **Panel admin** (`/admin`): verifikasi akun dengan nomor WA, alamat, dan foto KTP (foto dihapus setelah diputuskan) yang menghasilkan lencana **Terverifikasi**; laporan profil dari tombol **Laporkan** (detail toko, detail kemitraan, profil publik, dan tautan per UMKM di Cari produk toko); pengaturan angka bisnis dengan validasi; log tindakan admin. Pengguna mengajukan verifikasi dari **Akun → Verifikasi akun**. Akun admin dibuat lewat SQL:
  ```sql
  update public.profiles set is_admin = true
   where id = (select id from auth.users where email = '<email akun admin>');
  ```
  Pakai akun yang didaftarkan khusus untuk admin dan berhenti di layar pilih peran; setelah ditandai admin, akun itu langsung masuk ke `/admin`.
- **Mode demo:** akun demo Dapur Bu Sri (UMKM) dan Kedai Dimas (toko) dibuat oleh `supabase/seed.sql` (email dan kata sandi ada di file itu). Akun demo menampilkan bilah **Mode demo** dengan tombol pindah ke akun pasangan tanpa keluar-masuk. Membutuhkan `SUPABASE_SECRET_KEY` di `apps/web/.env`. Reset terjadwal data demo menyusul setelah alur nota.
- **Data dummy ramai:** `supabase/seed_ramai.sql` (jalan setelah `seed.sql`) menambah 8 UMKM dan 6 toko fiktif di Surabaya beserta riwayat sekitar 7 minggu: 22 kemitraan aktif, ±65 nota dengan berbagai status, pembayaran, chat, dan notifikasi, sehingga reputasi tampil. Akun demo ikut diberi riwayat: Bu Sri punya nota jatuh tempo hari ini, nota menunggu dicek uangnya, barang hampir kedaluwarsa, ajakan titip, dan toko mandiri; Kedai Dimas punya 2 pengajuan baru. Email akun dummy berakhiran `@contoh.titipjual.test`, kata sandinya sama dengan akun demo.
- **Toko mandiri (UMKM):** `/umkm/toko-mandiri` untuk mencatat toko langganan tanpa akun beserta kesepakatan harga setor dan jatuh tempo. Kesepakatan langsung berlaku, bisa diubah menjadi versi baru, dan hanya terlihat oleh UMKM pembuatnya.
- **Titipan dan surat titip (UMKM):** `/umkm/titipan` menampilkan barang di rak per toko langganan, peringatan kedaluwarsa, dan nota yang menunggu konfirmasi atau disanggah. `/umkm/titipan/antar` membuat surat titip dari produk di kesepakatan yang berlaku; lokasi dicatat bila GPS tersedia. `/umkm/titipan/<kemitraanId>/hitung` menghitung sisa per produk dan mengirim nota ke toko untuk dikonfirmasi. `/umkm/nota` menampilkan daftar nota dengan filter status, dan `/umkm/nota/<id>` menampilkan struk, riwayat, serta aksi Uang sudah diterima / Belum diterima. Toko melihat daftar di `/toko/setoran` dan mengonfirmasi atau menyanggah hitungan di `/toko/nota/<id>`; toko menandai sudah dibayar (tunai atau transfer dengan bukti opsional) dari bagian Perlu dibayar di `/toko/setoran` atau dari detail nota. `/toko/titipan` menampilkan barang di rak toko per UMKM dan produk, dengan peringatan kedaluwarsa.
- **Profil menerima titipan (toko):** `/toko/profil` berisi saklar menerima titipan yang tersimpan langsung, kategori, kapasitas, komisi, jadwal setor, jam buka, tipe pengunjung, aturan retur, dan deskripsi.
- **Token desain:** warna, font, dan komponen dasar (`components/ui/`) dari design system Figma. Aksen berganti terakota/teal lewat `data-peran`.

- **UI bersama (Gilbert):** kartu, lencana status, stepper terkontrol, dan keadaan kosong. Pratinjau development tersedia di `/umkm/komponen` dan `/toko/komponen` setelah login. Pratinjau tidak menyimpan transaksi.

Bagian awal dari Vincent sebelumnya belum pernah dijalankan. Migrasi, tes database, typecheck, dan uji alur masuk perlu dijalankan dulu oleh pemilik. RPC stok dan uang, seed, akun demo, peta, dan fitur lain mengikuti [TIMELINE](docs/TIMELINE.pdf).

## Landing publik

Halaman `/` menampilkan cara kerja, ilustrasi contoh, manfaat kedua peran, dan simulasi harga jual/harga setor/modal tanpa login. Pendaftaran tetap satu tombol dengan pemilihan peran setelah daftar. Sesuai keputusan pemilik, landing tidak memakai tombol Coba demo; juri masuk dengan akun demo.

## Beranda UMKM dan toko

Beranda membaca kemitraan, stok tersisa per pengantaran, nota, dan jumlah notifikasi belum dibaca melalui klien bersesi dan RLS. Total setoran hanya mencakup nota terkonfirmasi yang belum lunas; urutan tampilan mengikuti apa yang paling sering dikerjakan pengguna:

1. **Aksi cepat** di bawah salam: empat ubin. UMKM: Antar barang, Hitung sisa, Cari toko, Toko mandiri. Toko: Titipan di rak, Setoran, Cari produk, Pengajuan.
2. **Perlu dikerjakan**: satu daftar gabungan titipan hampir kedaluwarsa (saran dari tanggal kedaluwarsa zona WIB, bukan jadwal tersimpan), nota yang menunggu tindakan, dan pengajuan masuk (toko). Tiap baris ditulis sebagai tindakan dan tersambung ke halamannya; yang mendesak diberi tanda merah dan tampil di atas.
3. **Barang di rak** dan **ringkasan angka** (uang/setoran belum dibayar, mitra aktif, produk aktif atau pengajuan menunggu).

UMKM yang belum punya mitra dan titipan melihat panduan **Mulai menitip dalam 3 langkah** (tambah produk → cari toko atau catat toko mandiri → antar barang) sebagai pengganti panel kosong.

## Peta lokal

Komponen `components/peta/` memakai Leaflet dan OpenStreetMap. Pemilih lokasi mendukung GPS, klik peta, geser pin, dan koordinat manual. Pratinjau development tersedia di `/umkm/peta-uji` dan `/toko/peta-uji` tanpa menyimpan data. Ubin peta memerlukan internet; koordinat manual tetap tersedia.

## Menjalankan web di Windows

Jalankan dari direktori utama repo yang berisi `package.json` dan folder `apps`. Gunakan Node.js 24 dan npm. Halaman awal bisa dibuka tanpa akun atau Docker, tetapi variabel Supabase di `apps/web/.env.local` wajib diisi karena `proxy.ts` memeriksa sesi di setiap halaman (lihat bagian Supabase lokal).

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

Rumus nota bersama (`apps/web/lib/nota`: pembagian hitung sisa ke pengantaran, tagihan, untung, jatuh tempo, status lokasi) diuji dengan Vitest tanpa Supabase:

```powershell
npm test
```

Semua tes harus berstatus lulus (`passed`).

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

### Menerapkan skema, membuat tipe, dan menguji

Dengan Supabase lokal aktif, jalankan dari root:

```powershell
npx supabase db reset
npx supabase test db
npx supabase gen types typescript | Out-File -Encoding utf8 apps/web/lib/supabase/database.types.ts
```

`db reset` mengosongkan database lokal lalu menerapkan semua migrasi. `test db` menjalankan tes pgTAP dan harus berakhir dengan semua tes `ok`. Perintah ketiga menimpa tipe sementara dengan tipe dari skema. Jalankan ulang perintah ketiga setiap kali ada migrasi baru.

### Tes end-to-end

Tes Playwright di `apps/web/e2e` menjalankan alur emas (antar, hitung sisa, sanggah, revisi, konfirmasi, tandai bayar, uang diterima) serta tautan nota dengan pasangan akun khusus tes dari `supabase/seed_e2e.sql` (Dapur Uji dan Kedai Uji: produk, harga, dan pin sama dengan pasangan demo, tetapi tanpa riwayat). Akun demo tidak dipakai karena `seed_ramai.sql` mengisinya dengan riwayat. Tes ini membutuhkan database yang baru di-reset karena mengharapkan pasangan uji belum punya pengantaran. Jangan jalankan `seed_ramai.sql` atau `seed_e2e.sql` di database produksi. Dengan Supabase lokal aktif, jalankan dari root:

```powershell
npx supabase db reset
npm run e2e
```

Bila aplikasi belum menyala di http://localhost:3000, Playwright menjalankan `npm run dev` sendiri. Hasil gagal (trace dan tangkapan layar) tersimpan di `apps/web/test-results/`; laporan HTML dibuka dengan `npx playwright show-report` dari `apps/web`. Ulangi `db reset` sebelum menjalankan tes lagi.

### Membuat migrasi baru

Untuk perubahan berikutnya, buat satu file migrasi dari root:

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

### Produk Saya

Halaman `/umkm/akun/produk` membaca katalog dan modal milik UMKM. Tambah produk memakai `buat_produk`, ubah memakai `ubah_produk` dalam migrasi baru. Terapkan migrasi lokal tanpa reset, regenerasi tipe, lalu jalankan pgTAP dan typecheck.

### Cari toko

`/umkm/cari` memakai lokasi usaha milik sesi dan RPC PostGIS `cari_toko_radius` untuk toko yang menerima titipan. Pilih produk, ubah radius (1–100 km), filter jenis/jadwal/pengunjung, lihat daftar/peta dan detail. Jarak adalah garis lurus. Tiap kartu toko menampilkan perkiraan untung per barang dari komisi acuan toko itu (`lib/cari/untung.ts`: harga jual × (100% − komisi) − modal); bila komisi toko kosong, dipakai harga setor standar. Angka final tetap mengikuti kontrak. Urutan reputasi dan pengajuan menunggu integrasi modul terkait. Terapkan migrasi baru, regenerasi tipe, dan jalankan pgTAP/typecheck tanpa reset data lokal.

### Cari produk UMKM

`/toko/cari` memakai sesi toko dan RLS katalog publik, menampilkan produk aktif, nama usaha dan wilayah umum, pencarian nama, kategori, kecocokan kategori toko, serta pagination. Bagian toko adalah harga jual dikurangi harga setor standar; modal dan alamat privat tidak dibaca. Bagian Sedang Merintis menunggu modul label otomatis. Tidak ada migrasi baru.

### Ajakan titip (toko → UMKM)

Toko menekan **Ajak titip** pada kartu produk di `/toko/cari` (pesan opsional). Fungsi `ajak_titip` (migrasi `20261212130000_ajakan_titip.sql`) memeriksa peran toko, saklar menerima titipan, kepemilikan produk, kemitraan berjalan, satu ajakan menunggu per pasangan, kedaluwarsa 14 hari, dan jeda 7 hari setelah ditolak, lalu mengirim notifikasi `ajakan_titip` ke UMKM. Notifikasi membuka `/umkm/kemitraan/ajukan?ajakan=<id>`: toko dan produk sudah terisi, ada tombol **Tolak ajakan** (`tolak_ajakan`, notifikasi `ajakan_ditolak` ke toko). Pengajuan UMKM ke toko itu menandai ajakan **diterima** lewat pemicu pada `kemitraan`. Ajakan menunggu juga tampil di Kemitraan UMKM dan di daftar Perlu dikerjakan beranda. Tes: `supabase/tests/database/028_ajakan_titip.test.sql`.

### Tahap 7 — label dan reputasi
Label aktif memakai batas pengaturan, riwayat satu kali per akun, serta pemicu perubahan profil/pengantaran/nota. Migrasi memberi label pada akun lokal yang sudah memenuhi syarat. `rawat_label_merintis()` hanya untuk service_role; jadwalkan bersama job harian tim agar perubahan akibat waktu/pengaturan juga diproses. Label kedaluwarsa langsung tidak tampil. Katalog toko memiliki filter Sedang Merintis. Reputasi agregat 90 hari, minimal 5 nota; usulan penyebut laku dan nota terlambat belum dibayar masih menunggu konfirmasi tim (PRD). Integrasi peristiwa nota dan pembayaran perlu diuji bersama modul Matthew.


### Tahap 10D.2 — Profil publik dan pengajuan

Profil publik `/profil/umkm/[id]` dan `/profil/toko/[id]` dapat dibuka tanpa login, memakai RLS dan kolom katalog publik saja. Katalog UMKM hanya memuat produk aktif, dengan pagination 24 produk; modal, omzet, kontak akun, dan pin privat tidak dibaca. Tautan tersedia pada Akun kedua peran, katalog toko, dan detail toko. Detail toko menautkan pengajuan ke route kemitraan Vincent jika menerima titipan. Harga dan kontrak tetap diproses modul kemitraan. Tidak ada migrasi baru. Uji kedua profil dengan dan tanpa sesi, ID tidak valid, produk nonaktif, dan saklar penerimaan toko.
