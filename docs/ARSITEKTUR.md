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
│   └── api/                 Endpoint HTTP, termasuk konfirmasi nota
├── components/              Komponen UI yang dipakai beberapa halaman
├── server/                  Akses data dan operasi backend per fitur
└── lib/                     Rumus, skema validasi, dan tipe bersama
supabase/
├── config.toml              Konfigurasi Supabase lokal
└── migrations/              Riwayat perubahan database dalam SQL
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

Tailwind dipakai untuk gaya buatan tim. Leaflet/react-leaflet direncanakan untuk pin dan tampilan peta, dengan atribusi OpenStreetMap terlihat. Kueri radius dijalankan di database melalui `ST_DWithin` pada kolom geography berindeks. Muat peta pada halaman yang memerlukannya. Hosting yang direncanakan adalah Vercel dan Supabase di Singapura.

## Model data yang direncanakan

| Kelompok | Relasi dan alasan |
| --- | --- |
| Akun dan katalog | Supabase Auth → `profiles` → `umkm` atau `toko`. UMKM memiliki `produk` dan catatan `toko_mandiri`. Pisahkan informasi katalog dari modal, omzet, dan lokasi rumah presisi. |
| Kesepakatan | `kemitraan` menghubungkan UMKM dengan toko terdaftar dan menjadi induk `pesan`. Simpan syarat `kontrak`, rincian harga per produk, versi, serta persetujuan kedua pihak terhadap versi tersebut. |
| Pengantaran | `surat_titip` memuat tujuan, waktu, dan lokasi kunjungan. Setiap `surat_titip_item` memiliki identitas sendiri, produk, jumlah, dan tanggal kedaluwarsa. Referensikan item ini dari hitungan berikutnya. |
| Hitungan dan nota | Simpan stok awal periode, sisa, retur, terjual, identitas item pengantaran, dan snapshot harga jual/setor. Nomor nota stabil. Simpan revisi dan alasan selisih sebagai riwayat. Jumlah total nota berasal dari baris pada versi yang berlaku. |
| Setoran dan sinyal | `pembayaran` merujuk nota. `notifikasi` dimiliki penerima. `pengaturan` memuat ambang label. View reputasi membatasi sumbernya sesuai PRD. |

## Penulisan data dan akses

- Satu RPC Postgres membuat hitungan dan nota dalam satu transaksi. Lindungi saldo item pengantaran terhadap kunjungan bersamaan. Simpan identitas permintaan yang unik agar pengiriman ulang mengembalikan hasil yang sama. Perlakukan revisi sebagai versi dari hitungan yang sama.
- RLS membatasi perubahan produk dan toko mandiri ke pemiliknya. Chat, kontrak, surat titip, serta nota toko terdaftar hanya tersedia bagi pihak yang berelasi. Pilih kolom publik secara eksplisit saat membangun katalog. Aktifkan kebijakan Storage pada foto dan bukti pembayaran sesuai pembacanya.
- Tautan WA membawa token acak berumur terbatas untuk satu nota. Simpan hash token. GET membuka rincian minimum, POST memvalidasi token, batas percobaan, versi dan status sebelum mengubah nota. Kunci berhak istimewa hanya ada pada server. Uji juga tautan kedaluwarsa, konfirmasi ulang, dan revisi yang sudah digantikan.
- Realtime menyampaikan pesan atau notifikasi yang tersimpan. Gunakan pg_cron untuk pengingat berkala dan reset data demo yang dibatasi pada pasangan akun demo. Publikasi pesan mengikuti hak akses penerima.

## Pemeriksaan saat fitur dibuat

Uji rumus dengan Vitest, termasuk batas radius, dua pengantaran produk yang sama, hitungan kunjungan kedua, serta angka nota dari PRD. Jalankan pengujian SQL/RLS dengan akun dua mitra dan akun ketiga. Gunakan Playwright untuk alur antar → hitung → sanggah → revisi → konfirmasi → lunas dan konfirmasi toko mandiri melalui tautan. Alat uji fitur ditambahkan bersama implementasinya.
