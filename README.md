# TitipJual

Aplikasi konsinyasi makanan dan minuman untuk UMKM dan toko. Mulai dari [PRD](docs/PRD.md) untuk alur bisnis, [struktur folder](docs/ARSITEKTUR.md#struktur-folder) untuk penempatan kode frontend, backend, dan database, dan [AGENTS.md](AGENTS.md) untuk panduan kerja agen. Jadwal pengerjaan ada di [TIMELINE](docs/TIMELINE.pdf), dan sumber aset pihak luar di [ASET](docs/ASET.md).

## Coba aplikasinya (untuk juri)

Situs: **https://titipjual-ten.vercel.app**

Semua akun di bawah berisi data contoh (nama, nomor WA, dan alamat fiktif). **Kata sandi semua akun: `pass1234`**.

### Akun demo utama (disarankan)

| Peran | Email | Kata sandi | Isi akun |
| --- | --- | --- | --- |
| UMKM | `demo.umkm@titipjual.test` | `pass1234` | Dapur Bu Sri: 3 toko mitra, nota jatuh tempo hari ini, nota menunggu konfirmasi, uang perlu dicek, barang hampir habis masa titip, ajakan titip dari toko, dan satu toko mandiri |
| Toko | `demo.toko@titipjual.test` | `pass1234` | Kedai Dimas: 2 UMKM mitra dan 2 pengajuan titip baru yang menunggu tanggapan |
| Admin | `admin.juri@titipjual.test` | `pass1234` | Panel admin: verifikasi akun (KTP dan NIK), laporan pengguna, chat CS, dan pengaturan aturan |

Kedua akun demo menampilkan bilah **Mode demo** dengan tombol **Lihat sebagai…** untuk berpindah antara UMKM dan toko tanpa keluar-masuk. Email dan kata sandi akun demo dikunci agar tidak bisa diubah.

### Akun contoh lain

Akun ini sudah punya riwayat titipan sekitar 7 minggu, sehingga reputasi dan laporan terisi.

| Peran | Nama usaha | Email | Kata sandi |
| --- | --- | --- | --- |
| UMKM | Sambal Mbok Darmi | `sambal.darmi@contoh.titipjual.test` | `pass1234` |
| UMKM | Kue Kering Bu Lastri | `kue.lastri@contoh.titipjual.test` | `pass1234` |
| UMKM | Kopi Literan Aji | `kopi.aji@contoh.titipjual.test` | `pass1234` |
| UMKM | Keripik Pisang Nayla | `pisang.nayla@contoh.titipjual.test` | `pass1234` |
| UMKM | Jamu Seger Pak Harto | `jamu.harto@contoh.titipjual.test` | `pass1234` |
| UMKM | Basreng Pedas Rizky | `basreng.rizky@contoh.titipjual.test` | `pass1234` |
| UMKM | Cookies Citra | `cookies.citra@contoh.titipjual.test` | `pass1234` |
| UMKM | Rajut Dewi | `rajut.dewi@contoh.titipjual.test` | `pass1234` |
| Toko | Kantin Teknik ISTTS | `kantin.teknik@contoh.titipjual.test` | `pass1234` |
| Toko | Warung Kopi Pojok Gubeng | `kopi.pojok@contoh.titipjual.test` | `pass1234` |
| Toko | Oleh-oleh Sari Rasa | `sarirasa@contoh.titipjual.test` | `pass1234` |
| Toko | Minimarket Berkah Rungkut | `berkah.rungkut@contoh.titipjual.test` | `pass1234` |
| Toko | Koperasi Karyawan Sukolilo | `kopkar.sukolilo@contoh.titipjual.test` | `pass1234` |
| Toko | Kafe Sinar Senja | `sinar.senja@contoh.titipjual.test` | `pass1234` |

### Mencoba dari nol

Juri juga bisa mendaftar akun baru lewat **Daftar** dengan email apa pun. Konfirmasi email dimatikan, jadi akun langsung masuk ke pilihan peran (UMKM atau toko).

## Status

Repo berisi npm workspace dan aplikasi Next.js App Router dengan TypeScript dan Tailwind CSS.

### Alur v2 (14–15 Des 2026)

Aturan bisnisnya ada di [PRD § Alur v2](docs/PRD.md#alur-v2-keputusan-pemilik-14-des-2026). Bila bertentangan dengan butir lama di bawah, butir alur v2 ini yang berlaku. Database: `supabase/migrations/20261215000000_jadwal_mingguan.sql` dan `20261215000100_alur_v2.sql`.

- **Navigasi baru.** UMKM: Beranda · Cari toko · Tagihan · Laporan · Riwayat. Toko: Beranda · Syarat titip · Laporan · Riwayat. Menu lain (Produk saya, Toko mandiri, Cari produk, Tagihan toko, Notifikasi) ada di menu Akun.
- **Katalog publik** `/jelajah` (tab toko dan produk), `/jelajah/toko/<id>` (galeri, syarat, penilaian, tombol Titip/WhatsApp/Laporkan), dan `/jelajah/umkm/<id>`. Tamu diarahkan ke masuk lalu kembali ke toko yang sama. Tautan lama `/profil/...` dan `/umkm/cari/<id>` dialihkan ke sini.
- **Titip** `/umkm/titip/<tokoId>`: harga setor per produk dicek terhadap komisi minimal, tanggal ambil sisa tampil per produk. Titipan pertama diterima atau ditolak toko dari Beranda toko.
- **Kunjungan** `/umkm/kunjungan/<kemitraanId>`: pilih produk yang dihitung hari ini, isi jumlah masih di rak dan dibawa pulang (produk yang masa titipnya habis wajib dihitung), isi ulang rak, lokasi, lalu **Simpan & minta konfirmasi**. Produk yang masih di nota belum dikonfirmasi ditampilkan terkunci. Toko mandiri langsung tercatat. Revisi setelah toko menyanggah ada di `/umkm/nota/<id>/revisi`.
- **Tagihan** `/umkm/tagihan`, `/toko/tagihan` dan detailnya: dikelompokkan per toko dan jatuh tempo (tiap kunjungan atau mingguan), dengan Sudah saya bayar, Uang sudah diterima, Belum diterima, dan tombol WhatsApp.
- **Laporan** `/umkm/laporan`, `/toko/laporan` (minggu ini, bulan ini, bulan lalu) dengan pengeluaran manual. **Riwayat** `/umkm/riwayat`, `/toko/riwayat` dengan tab.
- **Syarat titip** `/toko/syarat` (juga langkah 2 onboarding toko) dan galeri foto toko. Onboarding UMKM tanpa omzet, pin dulu, dan kelurahan/kota terisi dari OpenStreetMap Nominatim.
- **Detail mitra** `/umkm/kemitraan/<id>` dan `/toko/pengajuan/<id>`: rak, tagihan, WhatsApp, dan Akhiri kemitraan (rak kosong dan semua lunas).
- **Saran produksi** dan **penilaian** toko/produk dari data nyata; label Sedang Merintis dengan aturan baru; pengingat masa titip habis menggantikan peringatan kedaluwarsa. Chat di aplikasi dihapus.
- **Seed:** demo Bu Sri sudah menitip ke Kedai Dimas (bayar mingguan tiap Jumat, sudah diterima) dan punya toko mandiri Warung Bu Yani. `seed_e2e.sql` kini belum bermitra; tes e2e dimulai dari titipan pertama.
- **Galeri foto** toko (`/toko/syarat`) dan produk (`/umkm/akun/produk/<id>`), maksimal 8 foto, tampil di Jelajah. Penilaian produk menampilkan % laku di toko sejenis.
- **Catatan:** riwayat di `seed_ramai.sql` masih dibuat dengan RPC alur lama (tetap jalan, dan syarat titip toko dummy sudah diisi). Seed ini juga dipakai sebagai data dummy produksi, lihat [DEPLOY](docs/DEPLOY.md).

### Umpan balik 15 Des 2026

Aturannya di [PRD § Perubahan 15 Des 2026](docs/PRD.md#perubahan-15-des-2026-umpan-balik-pemilik); bila bertentangan dengan butir di atas, butir ini yang berlaku. Database: `20261215000100_alur_v2.sql` (diubah, belum dipakai tim) dan `20261216000000_verifikasi_nik_dan_bantuan.sql` (baru).

- **Jelajah** `/jelajah` tanpa tab: produk UMKM langsung tampil, toko muncul bila dicari atau saat filter toko dipakai. Panel filter (lembar bawah di HP, kolom samping di layar lebar) dan kartu baru dipakai juga di **Cari toko** `/umkm/cari` (perkiraan untung, peta, bandingkan 2–3 toko) dan **Cari produk** `/toko/cari`.
- **Harga sama di semua toko:** form titip dan isi ulang tidak lagi punya isian harga; harga diambil dari Produk saya. Komisi toko menjadi syarat cocok, ditampilkan di Cari toko sebagai "Harga … cocok" atau "Toko minta komisi 25%, harga … memberi 20%".
- **Lama titip dan jadwal bayar** dipilih UMKM di form titip pertama. Toko tidak lagi mengisinya. Detail mitra menampilkan kesepakatan per kemitraan.
- **Profil toko** `/toko/profil` (lokasi, identitas, komisi, foto, penerimaan titipan, galeri). `/toko/syarat` dan `/toko/akun/profil` dialihkan ke sini. Onboarding toko satu langkah, dimulai dari pin GPS, dan bisa mengunggah lebih dari satu foto.
- **Pin lokasi** langsung menampilkan peta dan mencari GPS; pin bisa digeser. Onboarding UMKM: nama usaha dulu, lama usaha dihapus.
- **Toko mandiri** dicatat tanpa kontrak (`/umkm/toko-mandiri/baru`), lalu dibuka di `/umkm/kemitraan/<id>`.
- **Kunjungan** tanpa isian tidak layak jual. Sejak 16 Des: kunjungan sebagian, sisa boleh tetap di rak, dan nota hanya menampilkan Di rak, Laku, Masih di rak, Dibawa pulang (Retur hanya untuk data lama).
- **Uji akhir 18 Des:** persen laku dihitung dari barang yang selesai dihitung (laku + dibawa pulang), sama di laporan, PDF, dan penilaian. Batas pendapatan label Sedang Merintis bisa diubah admin. Ada halaman 404/galat berbahasa Indonesia, pop-up untuk tolak titipan, ajak titip, dan hapus pengeluaran, serta tautan kembali yang mengikuti halaman asal.
- **Verifikasi akun** meminta NIK dan nama sesuai KTP; NIK disamarkan setelah diputuskan.
- **Pusat bantuan** `/bantuan` (kotak cari, topik populer, topik per kelompok, jam layanan CS) dan **chat CS** `/bantuan/chat` (langsung ruang chat, topik dipilih lewat balasan cepat, pesan masuk realtime, bisa melampirkan foto atau video) dengan status Menunggu CS / Dibalas / Selesai di Pertanyaanku `/bantuan/chat/riwayat`; admin membalas dan menandai selesai di `/admin/bantuan`. **Kebijakan Privasi** `/privasi` dan **Syarat Layanan** `/syarat` ditautkan dari kaki halaman publik dan form daftar. Menu Bantuan ada di sidebar UMKM dan toko, dan ikon tanda tanya di kepala aplikasi HP.
- **Alamat lengkap UMKM** di profil usaha, terisi otomatis dari pin dan disimpan privat (`umkm_privat.alamat`, parameter baru `p_alamat` di `simpan_profil_umkm`).
- **Riwayat** bisa disaring tanggal. **Laporan** bisa memakai tanggal pilihan sendiri dan diunduh PDF lewat `/umkm/cetak/laporan` atau `/toko/cetak/laporan`.
- **Admin lokal:** setelah `npx supabase db reset`, masuk dengan `admin.lokal@contoh.test` (kata sandi sama dengan akun demo di `supabase/seed.sql`). Akun ini dibuat `seed_e2e.sql`, jadi hanya ada di database lokal.

Butir di bawah ini adalah status sebelum alur v2:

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
  Pakai akun yang didaftarkan khusus untuk admin dan berhenti di layar pilih peran; setelah ditandai admin, akun itu langsung masuk ke `/admin`. Untuk database lokal sudah ada `admin.lokal@contoh.test` dari `seed_e2e.sql`. Admin produksi dibuat dengan langkah 7 di [DEPLOY](docs/DEPLOY.md).
- **Mode demo:** akun demo Dapur Bu Sri (UMKM) dan Kedai Dimas (toko) dibuat oleh `supabase/seed.sql` (email dan kata sandi ada di file itu). Akun demo menampilkan bilah **Mode demo** dengan tombol pindah ke akun pasangan tanpa keluar-masuk. Membutuhkan `SUPABASE_SECRET_KEY` di `apps/web/.env`. Data demo tidak dikembalikan otomatis; perubahan juri tetap tersimpan.
- **Data dummy ramai:** `supabase/seed_ramai.sql` (jalan setelah `seed.sql`) menambah 8 UMKM dan 6 toko fiktif di Surabaya beserta riwayat sekitar 7 minggu: 22 kemitraan aktif, ±65 nota dengan berbagai status, pembayaran, chat, dan notifikasi, sehingga reputasi tampil. Akun demo ikut diberi riwayat: Bu Sri punya nota jatuh tempo hari ini, nota menunggu dicek uangnya, barang hampir kedaluwarsa, ajakan titip, dan toko mandiri; Kedai Dimas punya 2 pengajuan baru. Email akun dummy berakhiran `@contoh.titipjual.test`, kata sandinya sama dengan akun demo.
- **Toko mandiri (UMKM):** `/umkm/toko-mandiri` untuk mencatat toko langganan tanpa akun beserta kesepakatan harga setor dan jatuh tempo. Kesepakatan langsung berlaku, bisa diubah menjadi versi baru, dan hanya terlihat oleh UMKM pembuatnya.
- **Titipan dan surat titip (UMKM):** `/umkm/titipan` menampilkan barang di rak per toko langganan, peringatan kedaluwarsa, dan nota yang menunggu konfirmasi atau disanggah. `/umkm/titipan/antar` membuat surat titip dari produk di kesepakatan yang berlaku; lokasi dicatat bila GPS tersedia. `/umkm/titipan/<kemitraanId>/hitung` menghitung sisa per produk dan mengirim nota ke toko untuk dikonfirmasi. `/umkm/nota` menampilkan daftar nota dengan filter status, dan `/umkm/nota/<id>` menampilkan struk, riwayat, serta aksi Uang sudah diterima / Belum diterima. Toko melihat daftar di `/toko/setoran` dan mengonfirmasi atau menyanggah hitungan di `/toko/nota/<id>`; toko menandai sudah dibayar (tunai atau transfer dengan bukti opsional) dari bagian Perlu dibayar di `/toko/setoran` atau dari detail nota. `/toko/titipan` menampilkan barang di rak toko per UMKM dan produk, dengan peringatan kedaluwarsa.
- **Profil menerima titipan (toko):** `/toko/profil` berisi saklar menerima titipan yang tersimpan langsung, kategori, kapasitas, komisi, jadwal setor, jam buka, tipe pengunjung, aturan retur, dan deskripsi.
- **Token desain:** warna, font, dan komponen dasar (`components/ui/`) dari design system Figma. Aksen berganti terakota/teal lewat `data-peran`.

- **UI bersama (Gilbert):** kartu, lencana status, stepper terkontrol, dan keadaan kosong.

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

Komponen `components/peta/` memakai Leaflet dan OpenStreetMap. Pemilih lokasi mendukung GPS, klik peta, geser pin, dan koordinat manual. Ubin peta memerlukan internet; koordinat manual tetap tersedia.

## Deploy produksi

Panduan langkah demi langkah (Supabase Singapura, Vercel `sin1`, data dummy berfoto, akun admin produksi) ada di [docs/DEPLOY.md](docs/DEPLOY.md).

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

Tes Playwright di `apps/web/e2e` menjalankan alur emas (antar, hitung sisa, sanggah, revisi, konfirmasi, tandai bayar, uang diterima) serta tautan nota dengan pasangan akun khusus tes dari `supabase/seed_e2e.sql` (Dapur Uji dan Kedai Uji: produk, harga, dan pin sama dengan pasangan demo, tetapi tanpa riwayat). Akun demo tidak dipakai karena `seed_ramai.sql` mengisinya dengan riwayat. Tes ini membutuhkan database yang baru di-reset karena mengharapkan pasangan uji belum punya pengantaran. Jangan jalankan `seed_e2e.sql` di database produksi karena berisi akun tes dan admin lokal dengan kata sandi publik. `seed.sql` dan `seed_ramai.sql` boleh, sebagai data dummy produksi ([DEPLOY](docs/DEPLOY.md)). Dengan Supabase lokal aktif, jalankan dari root:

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
