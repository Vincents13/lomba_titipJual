# PRD TitipJual

Dasar produk adalah dokumen tim *TitipJual Dijelaskan_revisi1.html* dan keputusan pemilik pada 2 Desember 2026. PRD ini menjadi acuan bersama di repo. Prototipe visual menyusul.

## Tujuan dan pengguna

UMKM makanan dan minuman olahan perlu menemukan toko sekitar yang menerima titipan dan mengetahui berapa barang yang laku, berapa yang kembali, dan berapa rupiah yang harus disetor toko. Toko membutuhkan aturan titipan yang jelas dan kesempatan memeriksa hitungan sebelum membayar. Keberhasilan alur utama terlihat ketika kedua pihak bisa menelusuri satu nota lunas sampai ke pengantaran asalnya.

| Pengguna | Yang dapat dilakukan |
| --- | --- |
| Pemilik UMKM | Mengelola produk dan modal, mencari toko, menyepakati kontrak, mengantar barang, menghitung sisa, dan memantau setoran. |
| Pemilik toko terdaftar | Menawarkan ruang rak, mencari produk, menanggapi pengajuan, menyepakati kontrak, memeriksa hitungan, dan mencatat pembayaran. |
| Pemilik toko mandiri | Membuka nota tertentu dari tautan WhatsApp, memeriksa hitungan, mengonfirmasi atau melaporkan selisih. Catatan toko langganan dikelola privat oleh UMKM pembuatnya. |

UMKM mengantar sendiri. Uang berpindah langsung antara toko dan UMKM melalui transfer atau tunai. Ruang lingkup layanan berakhir pada pencatatan dan bukti setoran.

## Cakupan lomba

Pengelompokan mengikuti 23 fitur inti dan 6 pelengkap dalam dokumen tim. Utamakan perjalanan satu pasangan UMKM–toko sampai lunas, lalu lengkapi fitur inti lainnya.

| Area | Fitur inti |
| --- | --- |
| Publik (3) | Landing dengan simulasi harga setor. Daftar, masuk, dan profil awal sesuai peran. Halaman konfirmasi nota melalui tautan, pilihan melaporkan selisih, dan tawaran klaim profil. |
| UMKM (9) | Beranda dengan agenda kunjungan dan peringatan. Produk lengkap dengan foto, harga jual, harga setor standar, modal, masa simpan, informasi PIRT/halal. Cari toko melalui daftar dan peta. Detail toko. Kemitraan dengan chat dan kontrak. Catatan toko mandiri. Surat titip. Hitung sisa. Setoran dan nota yang bisa dibagikan. |
| Toko (7) | Beranda. Profil toko dengan saklar menerima titipan, kategori, kapasitas, jam buka, pengunjung, jadwal setor, aturan retur, pin, dan foto depan. Pengajuan masuk dengan opsi terima, tolak, atau usul perubahan. Cari produk UMKM dengan bagian Sedang Merintis. Titipan di rak per UMKM dan kedaluwarsa. Konfirmasi hitungan. Pencatatan pembayaran dengan bukti transfer opsional. |
| Lintas peran (4) | Notifikasi pengajuan, persetujuan kontrak, hitungan, jatuh tempo, dan kedaluwarsa. Reputasi. Label Sedang Merintis. Demo berganti peran. |

Pelengkap meliputi profil publik, perbandingan hingga tiga toko, cetak/PDF nota, daftar mitra UMKM, verifikasi lokasi dari kunjungan berulang, dan panel admin. Antarmuka ditujukan untuk HP dan laptop. Form kunjungan harus nyaman diisi satu tangan.

## Aturan dan skenario penerimaan

### Temukan dan sepakati

- Cari toko berdasarkan lokasi dan masa simpan produk. Saran awal untuk ≤2 hari adalah 3 km, 3–14 hari 5 km, 15–60 hari 10 km, dan >60 hari 15 km. Pengguna dapat mengganti radius, menyaring jenis toko, jadwal setor dan pengunjung, serta mengurutkan jarak atau reputasi. Alamat rumah UMKM yang tampil ke pengguna lain dibatasi sampai kelurahan.
- Chat melekat pada satu pengajuan. Kontrak memuat harga jual dan harga setor **per produk**, jadwal bayar, dan aturan retur. Untuk toko terdaftar, kedua pihak harus menyetujui versi kesepakatan yang sama sebelum pengantaran.
- Harga jual Rp12.000, harga setor Rp9.600, dan modal Rp6.500 menghasilkan bagian toko Rp2.400 serta untung UMKM Rp3.100 per bungkus laku. Persentase bagian toko dapat ditampilkan sebagai informasi turunan.

### Antar dan hitung

- **Keputusan pemilik:** stok dihitung per pengantaran. Untuk barang dengan produk dan toko yang sama, pengguna tetap dapat mengenali pengantaran lama dan baru, jumlah awal, kedaluwarsa, dan sisa masing-masing. Surat titip serta kunjungan hitung sisa merekam waktu dan lokasi.
- Pada hitungan pertama, stok awal adalah jumlah yang diantar. Pada hitungan berikutnya untuk baris yang sama, gunakan sisa dari hitungan sebelumnya yang sudah disahkan. Terjual pada kunjungan = stok awal periode − sisa layak jual − retur periode. Semua jumlah bilangan bulat ≥0 dan sisa + retur maksimal sebesar stok awal periode.
- Contoh Bu Sri: 30 bungkus, sisa 8, retur 2 menghasilkan 20 terjual, nota Rp192.000, margin barang terjual Rp62.000, dan rugi modal retur Rp13.000. Bila besok tersisa 5 dari 8 tanpa retur, tagihan tambahan hanya 3 × Rp9.600. Kiriman baru sebanyak 10 bungkus memiliki hitungan sendiri.
- Nilai rupiah disimpan bulat. Nota menyimpan harga yang digunakan per baris sehingga perubahan harga sesudahnya tidak mengubah nota lama.

### Konfirmasi dan lunasi

- Hitung sisa menerbitkan nota berstatus menunggu konfirmasi. Toko dapat mengonfirmasi menjadi belum dibayar, atau memilih **Ada yang tidak sesuai** dan mengisi alasan.
- **Keputusan pemilik:** jika ada selisih, UMKM merevisi hitungan dan toko mengonfirmasi ulang. Nomor nota tetap sama. Alasan, hitungan sebelum/sesudah, waktu, dan pelaku revisi dapat ditelusuri. Tagihan dan pengurangan stok untuk versi lama tidak boleh terhitung dua kali.
- Toko terdaftar mencatat pembayaran transfer atau tunai. Nota yang sudah dibayar tampil lunas. Nota terkonfirmasi yang melewati jatuh tempo dan masih memiliki tagihan tampil terlambat.
- Toko mandiri dapat memeriksa, menyetujui, atau menyanggah satu nota lewat tautan tanpa login. Membuka pratinjau tautan saja tidak mengubah status. Konfirmasi melalui tautan dikecualikan dari reputasi publik.

### Nilai dan demo

- Reputasi toko menunjukkan ketepatan waktu setor. Reputasi UMKM menunjukkan tingkat laku. Hanya transaksi yang dikonfirmasi kedua pihak lewat akun yang memenuhi syarat.
- Label **Sedang Merintis** diberikan jika minimal dua syarat terpenuhi: usia usaha ≤2 tahun, omzet bulanan ≤Rp25 juta, dan jumlah toko aktif <5. Hitung toko terdaftar dan toko mandiri. Label berakhir ketika syarat yang terpenuhi kurang dari dua atau masa maksimal 90 hari tercapai.
- Juri dapat berganti peran UMKM/toko dan mengikuti transaksi contoh yang sama. Reset terjadwal hanya mencakup data demo. Gunakan data contoh yang jelas ditandai.

## Keputusan yang masih terbuka

| Sebelum mengerjakan | Konfirmasi yang dibutuhkan |
| --- | --- |
| Kontrak dan kunjungan | Usulan teknis mengunci harga saat pengantaran. Sepakati perlakuan stok lama saat harga kontrak berubah dan alur kesepakatan untuk toko tanpa akun. |
| Nota dan setoran | Apakah satu kunjungan boleh menggabungkan beberapa pengantaran ke satu nota dengan rincian per baris? Bagaimana menentukan tanggal jatuh tempo dan siapa yang menandai lunas untuk toko mandiri? |
| Lokasi kunjungan | Jika izin lokasi ditolak atau GPS gagal, apakah kunjungan bisa disimpan? |
| Label dan reputasi | Tetapkan awal periode 90 hari, penyebut tingkat laku, dan periode perhitungan reputasi sebelum skor ditampilkan. |
| Desain dan aset | Pemilik mengirim prototipe. Status penggunaan font eksternal, ikon, dan komponen pihak ketiga mengikuti klarifikasi panitia. |

## Batas pengumpulan

Menurut Rulebook Web Application Techcomfest 2027 bagian G dan I, tim mengumpulkan video demo melalui Google Drive, URL aplikasi publik, dan repo GitHub paling lambat **18 Desember 2026 pukul 23.59 WIB**. Karya dan desain harus orisinal. Tim bertanggung jawab atas keamanan data serta harus dapat menunjukkan dan menjelaskan kode yang dibantu AI.
