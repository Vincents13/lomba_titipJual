# Panduan agen TitipJual

Berlaku untuk seluruh repo. Gunakan bahasa Indonesia untuk dokumentasi produk, pesan antarmuka, dan komunikasi dengan pemilik.

## Mulai dari sini

1. Baca [PRD](docs/PRD.md) untuk istilah, cakupan, keputusan pemilik, contoh angka, dan pertanyaan terbuka. Ini acuan perilaku produk.
2. Ikuti [struktur folder dan contoh penempatan file](docs/ARSITEKTUR.md#struktur-folder) saat menambah halaman, komponen, operasi backend, atau migrasi. Baca [README](README.md) untuk status implementasi dan cara menjalankan proyek.
3. Periksa file yang terkait dengan tugas. Bedakan fitur yang tertulis di PRD dari fitur yang sudah ada di kode.

## Cara bekerja dengan pemilik

- Pemilik menjalankan sendiri perintah operasional, termasuk npm/npx, instalasi, server, tes, build, migrasi, seed, Git, dan deploy. Siapkan file dan berikan perintah beserta direktori kerja, prasyarat, dampak, dan tanda berhasil. Laporkan verifikasi yang benar-benar dilakukan.
- Prototipe visual akan dikirim pemilik. Sampai tersedia, gunakan halaman awal hanya untuk mengecek aplikasi dapat dimuat. Saat prototipe tiba, gunakan untuk tampilan dan navigasi. Tanyakan bila perilakunya bertentangan dengan PRD.
- Saat pemilik menetapkan atau mengubah aturan bisnis, perbarui bagian terkait di PRD dalam perubahan yang sama. Catat konsekuensi teknis di arsitektur bila diperlukan. Hindari membuat salinan PRD per agen.
- Kerjakan fitur inti sesuai tugas aktif. Untuk pilihan yang memengaruhi tagihan, hak akses, reputasi, atau riwayat transaksi dan belum dijawab di PRD, jelaskan contoh kasusnya kepada pemilik sebelum menetapkan perilakunya.
- Saat menyerahkan pekerjaan, sebutkan file yang berubah, skenario penerimaan yang dicakup, perintah yang perlu dijalankan pemilik, serta hal yang masih terbuka. Perbarui status di README bila kemampuan aplikasi berubah.

## Konvensi implementasi

- Gunakan istilah domain dari PRD, khususnya harga setor, pengantaran, hitung sisa, dan nota. Pisahkan data tiap pengantaran bahkan untuk produk dan toko yang sama.
- Taruh rumus tampilan yang dipakai bersama di `apps/web/lib/`. Untuk perubahan stok atau uang, database memvalidasi dan menghitung hasil akhir dalam transaksi. Gunakan contoh PRD sebagai skenario uji kedua lapisan.
- Simpan perubahan database sebagai migrasi berversi di `supabase/migrations/`. Periksa siapa yang dapat membaca dan mengubah data melalui RLS. Buat perubahan lanjutan lewat migrasi baru setelah migrasi sebelumnya sudah dipakai tim.
- Gunakan aset milik tim sesuai keputusan lomba. Catat sumber dan keputusan penggunaan aset eksternal saat pemilik memberikan konfirmasi. Jaga agar tim dapat menjelaskan kode dan rumus yang digunakan.
