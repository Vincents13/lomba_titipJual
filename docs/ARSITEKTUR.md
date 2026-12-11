# Arsitektur TitipJual

Dokumen ini menjelaskan rancangan implementasi. Cakupan dan keputusan bisnis ada di [PRD](PRD.md). Status fitur yang telah tersedia ada di [README](../README.md).

## Struktur folder

TitipJual memakai satu aplikasi Next.js. Halaman dikelompokkan menurut pengguna yang membukanya. Kode backend dikelompokkan menurut fitur agar UMKM dan toko dapat membaca serta memperbarui nota yang sama.

```text
apps/web/
├── app/
│   ├── layout.tsx           Layout utama dan bahasa halaman
│   ├── globals.css          Gaya global dan Tailwind
│   ├── (publik)/page.tsx    Halaman awal di URL /
│   ├── umkm/                Halaman di /umkm/...
│   ├── toko/                Halaman di /toko/...
│   ├── auth/konfirmasi/     Tujuan tautan konfirmasi email
│   └── api/                 Endpoint HTTP, termasuk konfirmasi nota
├── proxy.ts                 Penyegar sesi dan pengalihan optimistis (nama baru middleware di Next 16)
├── components/              Komponen UI yang dipakai beberapa halaman
├── server/                  Akses data dan operasi backend per fitur
└── lib/                     Rumus, skema validasi, dan tipe bersama
supabase/
├── config.toml              Konfigurasi Supabase lokal
├── migrations/              Riwayat perubahan database dalam SQL
└── tests/database/          Tes pgTAP untuk skema dan RLS
docs/                        PRD dan arsitektur
AGENTS.md                    Cara kerja agen di repo
```

### Memilih tempat untuk file baru

| Saat membuat | Tempat dan contoh |
| --- | --- |
| Halaman atau form | Tempatkan berdasarkan URL, misalnya `app/umkm/titipan/[id]/hitung-sisa/page.tsx`. Form khusus halaman itu bisa berada di sebelahnya sebagai `form-hitung-sisa.tsx`. Grup `(publik)` menata halaman publik tanpa menambah segmen URL. |
| UI lintas halaman | Pindahkan ke `components/` ketika ada pemakai kedua. Misalnya, rincian harga pada nota yang dibaca UMKM dan toko dapat memakai `components/rincian-nota.tsx`. |
| Operasi yang membutuhkan sesi atau database | Kelompokkan di `server/<fitur>/`. Modul baca seperti `server/nota/queries.ts` dipanggil dari Server Component. Server Actions seperti `server/nota/actions.ts` memeriksa sesi dan input sebelum memanggil database. Gunakan penanda `server-only` pada modul data privat dan `"use server"` pada modul Server Actions. |
| Endpoint HTTP | Simpan `route.ts` di `app/api/`. Contoh: halaman `app/(publik)/konfirmasi/[token]/page.tsx` menampilkan nota, sedangkan `app/api/nota/konfirmasi/route.ts` menerima POST dan memanggil operasi di `server/nota/`. Server Component dapat memanggil modul baca langsung. |
| Aturan yang dipakai form dan server | Simpan di `lib/<fitur>/`, misalnya `lib/nota/hitung-setoran.ts` dan tes Vitest di sebelahnya. Kode ini dapat diimpor browser sehingga harus bebas dari rahasia dan dependensi server. Klien Supabase browser untuk Realtime dapat ditempatkan di `lib/supabase/browser.ts`, klien bersesi untuk server di `server/supabase/`. |
| Skema dan perubahan stok | Tambahkan SQL berversi di `supabase/migrations/`. Tabel, indeks, RLS, fungsi transaksi, dan kebijakan Storage ikut dalam riwayat migrasi. Data awal untuk demo kelak masuk `supabase/seed.sql`. |

**Contoh alur hitung sisa.** UMKM membuka halaman pengantaran di `app/umkm/`. Form menghitung pratinjau melalui `lib/nota/`. Saat dikirim, Server Action di `server/nota/` memvalidasi permintaan dan memanggil fungsi Postgres. Fungsi dari `supabase/migrations/` mencatat hitungan per item pengantaran dan menerbitkan nota dalam satu transaksi. Halaman toko di `app/toko/` membaca nota yang sama melalui modul baca server. Nama file fitur di tabel adalah contoh untuk tahap implementasi.

Tailwind dipakai untuk gaya buatan tim. Leaflet/react-leaflet direncanakan untuk pin dan tampilan peta, dengan atribusi OpenStreetMap terlihat. Kueri radius dijalankan di database melalui `ST_DWithin` pada kolom geography berindeks. Muat peta pada halaman yang memerlukannya. Hosting yang direncanakan adalah Vercel dan Supabase di Singapura. Region fungsi Vercel diatur ke Singapura (`sin1`) agar kode server dekat dengan database, karena bawaannya di Amerika. Kecepatan diukur setelah deploy pertama. Aplikasi tidak memakai fitur khusus Vercel sehingga dapat dipindah ke hosting lain bila perlu.

## Model data yang direncanakan

| Kelompok | Relasi dan alasan |
| --- | --- |
| Akun dan katalog | Supabase Auth → `profiles` → `umkm` atau `toko`. UMKM memiliki `produk` dan catatan `toko_mandiri`. Pisahkan informasi katalog dari modal, omzet, dan lokasi rumah presisi. |
| Kesepakatan | `kemitraan` menghubungkan UMKM dengan toko terdaftar dan menjadi induk `pesan`. `kontrak` bersifat append-only: setiap perubahan menambah versi berisi harga jual/setor per produk, jenis jatuh tempo (saat kunjungan, H+X, tanggal tetap), dan aturan retur, beserta persetujuan kedua pihak terhadap versi itu. Toko mandiri memakai struktur versi yang sama tanpa kolom persetujuan toko. |
| Pengantaran | `surat_titip` memuat tujuan, waktu, lokasi, akurasi, dan status lokasi kunjungan. Setiap `surat_titip_item` memiliki identitas sendiri, produk, jumlah, tanggal kedaluwarsa, versi kontrak, dan snapshot harga jual/setor saat diantar. |
| Hitungan dan nota | Satu `hitung_sisa` per kunjungan menerbitkan satu nota untuk semua barang sejak hitungan terakhir. Simpan input per produk (sisa akhir, retur, ditarik) dan hasil pembagian per item pengantaran (sisa awal, retur, ditarik, laku, sisa akhir, harga terkunci). Nomor nota stabil. Simpan revisi dan alasan selisih sebagai riwayat. Jumlah total nota berasal dari baris pada versi yang berlaku. |
| Setoran dan sinyal | `pembayaran` merujuk nota dan mencatat siapa yang menandai bayar, tanggalnya, metode, bukti, serta konfirmasi atau penolakan UMKM. `notifikasi` dimiliki penerima. `pengaturan` memuat ambang label, batas lunas otomatis, radius dan akurasi GPS. `label_merintis` mencatat tanggal mulai dan berakhir agar label hanya diberikan sekali per akun. View reputasi membatasi sumbernya ke 90 hari terakhir sesuai PRD. |

**Pembagian hitungan ke pengantaran.** Untuk setiap produk, RPC mengambil item pengantaran yang masih punya sisa, diurutkan dari waktu antar tertua. Sisa akhir diisi dari item terbaru. Barang yang keluar dari rak diisi dari item tertua dengan urutan retur, lalu ditarik, lalu laku. Rumus pembagian yang sama ditulis di `lib/nota/` untuk pratinjau form dan diuji dengan contoh PRD (Rp339.200 dan Rp340.000), sedangkan hasil yang disimpan tetap dihitung oleh database.

## Penulisan data dan akses

- **Keamanan login:**
  - **Kata sandi:** dikelola Supabase Auth. Kata sandi disimpan sebagai hash bcrypt dan tidak pernah disimpan atau dicatat aplikasi. Aturannya minimal 8 karakter, berisi huruf dan angka, dengan batas laju per IP (`supabase/config.toml`).
  - **Sesi:** access token JWT 1 jam ditambah refresh token sekali pakai (rotasi; pemakaian ulang mencabut sesi). Keduanya ada di cookie `SameSite=Lax`, dan `Secure` di produksi. `getClaims()` memverifikasi tanda tangan JWT pada setiap permintaan. Cookie sengaja tidak HttpOnly karena klien browser memerlukannya untuk Realtime.
  - **Form:** Server Actions menolak permintaan dari origin lain (CSRF). Pesan galat login dan lupa sandi tidak membocorkan email mana yang terdaftar. Parameter `lanjut` disaring oleh `amankanLanjut` agar tidak bisa dipakai untuk pengalihan ke situs lain.
  - **Header:** `next.config.ts` memasang `frame-ancestors 'none'`, `form-action 'self'`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, dan HSTS.
  - **Foto:** jenis file diperiksa dari byte awalnya (JPG/PNG/WEBP), maksimal 5 MB, dan disimpan di folder milik pengguna sendiri.
  - **Tautan email:** templat di `supabase/templates/` memakai `token_hash` agar tautan bisa dibuka di perangkat lain. Isi templat yang sama di dashboard cloud.
- **Kemitraan dan kontrak:** migrasi `20261208120000_kemitraan_kontrak.sql`. Tabel `kemitraan` dan `kontrak` tidak memberi hak tulis ke pengguna, jadi penulisan lewat RPC SECURITY DEFINER yang memeriksa pemanggilnya sendiri: `ajukan_kemitraan`, `usulkan_perubahan_kontrak`, `setujui_kontrak`, `tolak_kontrak`, `batalkan_pengajuan`, dan `akhiri_kemitraan`. Fungsi pembantu di skema `privat` dicabut hak eksekusinya dari pengguna. Status tiap versi (disetujui, ditolak, digantikan, menunggu) dibaca dari view `kontrak_dengan_status` (security invoker). Surat titip memakai `kontrak_berlaku(kemitraan_id, waktu)`, yang mengembalikan 0 atau 1 baris versi berlaku pada waktu itu, lalu menyalin harga dari `kontrak_item` versi tersebut. RPC yang sama membuat notifikasi untuk pihak lain. Halaman ada di `app/umkm/(aplikasi)/kemitraan` dan `app/toko/(aplikasi)/pengajuan`, dengan komponen bersama di `components/kemitraan/`.
- **Toko mandiri:** `catat_toko_mandiri` membuat baris `toko_mandiri`, `kemitraan` berstatus `aktif`, dan kontrak versi 1 dalam satu transaksi. Perubahan kesepakatan memakai `usulkan_perubahan_kontrak` (versi langsung berlaku karena `tulis_versi_kontrak` mengisi `berlaku_sejak` untuk toko mandiri), data toko diubah lewat `ubah_toko_mandiri`, dan mengakhiri memakai `akhiri_kemitraan`. Surat titip ke toko mandiri tetap mengambil harga dari `kontrak_berlaku`.
- **Notifikasi:** baris `notifikasi` hanya ditulis fungsi database (`privat.kirim_notifikasi`, trigger, dan job pg_cron). Pengguna hanya membaca miliknya dan hanya boleh mengubah `dibaca_pada`. Lonceng (`components/notifikasi/lonceng.tsx`) mengambil angka awal dari layout lalu berlangganan INSERT dengan filter `penerima_id`. `bukaNotifikasi` menandai dibaca lalu redirect ke `tautan`, yang diperiksa harus jalur internal. Helper `lib/supabase/realtime.ts` memasang token sesi sebelum berlangganan.
- **Job harian** (`20261209120000_job_harian.sql`): pg_cron menjalankan `privat.job_harian()` pukul 00.00 UTC (07.00 WIB). Isinya `job_pengingat_jatuh_tempo`, `job_nota_terlambat`, `job_lunas_otomatis`, `job_kedaluwarsa`, lalu `public.rawat_label_merintis()` bila fungsi label sudah ada. Tiap job berjalan dalam subtransaksi sendiri, sehingga kegagalan satu job hanya dicatat sebagai warning. Tabel `privat.pengingat_terkirim` menjamin setiap pengingat dikirim sekali walau job berjalan ulang. Semua job menerima `p_hari_ini` untuk simulasi tanggal di tes dan demo, serta tidak bisa dipanggil `anon`/`authenticated`. Lunas otomatis mengubah pembayaran menjadi diterima, menulis `nota_peristiwa` `lunas_otomatis` tanpa pelaku, dan mencabut tautan WA. Tautan notifikasi nota memakai `/umkm/nota/<id>` dan `/toko/nota/<id>`, jadi halaman nota perlu memakai jalur ini.
- **Mode demo** (`20261209140000_mode_demo.sql`, `supabase/seed.sql`): `profiles.is_demo` dan `privat.pasangan_demo` menentukan pasangan akun. `public.akun_pasangan_demo()` mengembalikan email akun pasangan hanya bila pemanggil dan pasangannya sama-sama demo. `gantiPeranDemo` (`server/demo/actions.ts`) membuat tautan magic link lewat Auth Admin API (`server/supabase/admin.ts`, kunci rahasia, hanya server), menutup sesi lokal, lalu `verifyOtp` dengan `token_hash`, sehingga token tidak pernah sampai ke browser. Trigger `akun_demo_terkunci` menolak perubahan email/kata sandi akun demo kecuali sesi admin menyalakan `titipjual.ubah_akun_demo`. Seed dilewati bila akun demo sudah ada; data pengantaran dan nota contoh menyusul setelah RPC nota.
- **Chat kemitraan:** pesan ditulis langsung ke tabel `pesan` lewat Server Action `kirimPesan` (RLS mengizinkan para pihak selama kemitraan diajukan atau aktif; `pengirim_id` diisi `auth.uid()`). `components/kemitraan/panel-chat.tsx` berlangganan `postgres_changes` INSERT dengan filter `kemitraan_id`, dan Realtime menegakkan RLS baca. Trigger `pesan_notifikasi` (migrasi `20261209090000_chat_kemitraan.sql`, diperbaiki di `20261209100000_chat_notifikasi_per_jenis.sql`) membuat notifikasi `pesan_baru` hanya bila penerima belum punya notifikasi `pesan_baru` belum dibaca untuk kemitraan yang sama; notifikasi jenis lain tidak menahannya. Panel chat memasang token sesi ke Realtime (`realtime.setAuth`) sebelum bergabung ke kanal; tanpa itu langganan berjalan sebagai anonim dan ditolak RLS.
- **Profil menerima titipan:** pemilik toko mengubah kolom titipan langsung lewat `update` yang dibatasi RLS dan hak kolom; `lokasi_terverifikasi` tidak termasuk kolom yang boleh diubah. Migrasi `20261208150000_profil_titipan_toko.sql` mengunci nilai `tipe_pengunjung` (lihat `TIPE_PENGUNJUNG` di `lib/profil/pilihan.ts`) dan format `jam_buka` (`07.00–21.00`).
- **Auth:** `proxy.ts` menyegarkan sesi dan mengalihkan pengunjung tanpa sesi dari `/umkm`, `/toko`, `/pilih-peran`, dan `/atur-sandi` ke `/masuk`. Layout `app/umkm/(aplikasi)` dan `app/toko/(aplikasi)` mengalihkan akun yang belum punya profil ke `/umkm/mulai` atau `/toko/mulai`. Profil awal disimpan lewat RPC `simpan_profil_umkm`, `buat_produk`, dan `simpan_profil_toko` (SECURITY INVOKER, sehingga RLS tetap berlaku). Peran diperiksa di layout lewat `server/auth/sesi.ts` (`wajibPeran`). Setiap Server Action tetap memeriksa sesi sendiri, dan RLS menjadi penjaga terakhir. Profil dibuat trigger `privat.tangani_pengguna_baru` dari metadata pendaftaran. Peran hanya bisa `umkm` atau `toko`, dan hak admin tidak pernah berasal dari metadata.
- **Surat titip** (`20261211085701_surat_titip.sql`): `buat_surat_titip` (SECURITY DEFINER) hanya menerima UMKM pada kemitraan `aktif`, toko terdaftar maupun mandiri. Harga tiap item disalin dari `kontrak_item` versi `kontrak_berlaku(kemitraan, now())`, sehingga usulan yang belum disetujui tidak berpengaruh dan produk di luar kontrak ditolak. Produk nonaktif ditolak walau masih ada di kontrak (keputusan 11 Des), dengan pesan yang menyebut nama produknya; hitung sisa tidak memeriksa status aktif. Jumlah bilangan bulat 1–100.000, produk tidak dobel, kedaluwarsa tidak sebelum `privat.hari_ini_wib()`, dan `sisa` diisi sama dengan jumlah. Lokasi boleh kosong; `privat.status_lokasi_kunjungan` menilai jarak ke pin toko atau toko mandiri dengan `gps_radius_m` dan `gps_akurasi_maks_m` (jarak dibulatkan ke sentimeter, tanpa pin berarti status kosong) dan akan dipakai ulang hitung sisa. `id_permintaan` membuat pengiriman ulang mengembalikan surat yang sama; kode yang sama untuk pemanggil atau kemitraan lain ditolak. Kemitraan dikunci `FOR SHARE` agar `akhiri_kemitraan` menunggu pengantaran yang sedang berjalan. Nota yang belum dikonfirmasi tidak menghalangi surat titip. Tes: `supabase/tests/database/020_surat_titip.test.sql`.
- **Rumus nota (`lib/nota`):** fungsi murni tanpa rahasia untuk pratinjau form, diuji Vitest dengan contoh PRD (`npm test`). `bagiKePengantaran` membagi sisa akhir dari item terbaru dan retur, ditarik, laku dari item tertua; `ringkasNota` dan `hitungUntung` menghitung terjual, tagihan, untung, dan rugi modal retur; `hitungJatuhTempo` dan `statusTampil` memakai tanggal WIB berbentuk `YYYY-MM-DD`; `statusLokasi` memakai haversine dengan radius dan akurasi dari pengaturan. RPC database wajib memakai aturan yang sama dan hasilnya yang disimpan. Konsekuensi keputusan 10 Des untuk RPC: nomor `NT-0001` dari satu sequence global, hitung sisa ditolak bila kemitraan masih punya nota `menunggu_konfirmasi` atau `disanggah`, `surat_titip_item.sisa` hanya diperbarui saat konfirmasi, dan `nota.jatuh_tempo` diisi saat konfirmasi dari tanggal terbit (`dihitung_pada` WIB).
- **Pola hak akses database:**
  - Setiap tabel memakai RLS, dan hak `anon`/`authenticated` diberikan ulang secara eksplisit, termasuk per kolom. Contohnya, pengguna tidak dapat mengubah `profiles.is_admin` atau `toko.lokasi_terverifikasi`.
  - Fungsi bantu RLS ada di skema `privat`, yang tidak diekspos Data API.
  - Tabel stok dan uang (kontrak, surat titip, nota, pembayaran) hanya punya kebijakan baca. Penulisannya lewat RPC.
- **Data privat dipisah tabel:** modal ada di `produk_biaya`, omzet dan lokasi rumah ada di `umkm_privat`. Katalog publik hanya berisi kolom yang boleh terlihat.
- **Status nota yang disimpan:** `menunggu_konfirmasi`, `disanggah`, `belum_dibayar`, `dibayar_menurut_toko`, `bermasalah`, dan `lunas`. Status terlambat diturunkan saat dibaca dari `belum_dibayar` dengan jatuh tempo yang sudah lewat.
- Satu RPC Postgres membuat hitungan dan nota dalam satu transaksi. Lindungi saldo item pengantaran terhadap kunjungan bersamaan. Simpan identitas permintaan yang unik agar pengiriman ulang mengembalikan hasil yang sama. Perlakukan revisi sebagai versi dari hitungan yang sama.
- RLS membatasi perubahan produk dan toko mandiri ke pemiliknya. Chat, kontrak, surat titip, serta nota toko terdaftar hanya tersedia bagi pihak yang berelasi. Pilih kolom publik secara eksplisit saat membangun katalog. Aktifkan kebijakan Storage pada foto dan bukti pembayaran sesuai pembacanya.
- Tautan WA membawa token acak untuk satu nota. Token berlaku sampai nota lunas atau sampai batas waktu dari pengaturan, dan UMKM dapat membuat ulang tautan. Simpan hash token. GET membuka rincian minimum. POST memvalidasi token, batas percobaan, versi, dan status sebelum mengonfirmasi, menyanggah, atau menandai sudah membayar. Kunci berhak istimewa hanya ada pada server. Uji juga tautan kedaluwarsa, konfirmasi ulang, dan revisi yang sudah digantikan.
- Perubahan status nota dijaga di database: hanya transisi yang tertulis di PRD yang diterima, dan status lunas tidak dapat diubah lagi.
- Realtime menyampaikan pesan atau notifikasi yang tersimpan. Gunakan pg_cron untuk job harian, yaitu pengingat hari ke-3 dan ke-6, lunas otomatis setelah 7 hari, penandaan terlambat, serta pemeriksaan label Sedang Merintis. Reset data demo dibatasi pada pasangan akun demo. Publikasi pesan mengikuti hak akses penerima.

## Pemeriksaan saat fitur dibuat

Uji rumus dengan Vitest, termasuk batas radius, pembagian sisa/retur/ditarik ke dua pengantaran dengan harga berbeda, hitungan kunjungan kedua, status lokasi, serta angka nota dari PRD. Jalankan pengujian SQL/RLS dengan akun dua mitra dan akun ketiga di `supabase/tests/database/` (pgTAP, `npx supabase test db`). Gunakan Playwright untuk alur antar → hitung → sanggah → revisi → konfirmasi → lunas dan konfirmasi toko mandiri melalui tautan. Alat uji fitur ditambahkan bersama implementasinya.
