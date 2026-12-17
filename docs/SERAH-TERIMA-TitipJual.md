# Dokumen Serah Terima TitipJual (Alur v2)

Versi 1 · 14 Desember 2026 · untuk tim programmer
Batas pengumpulan lomba: **Jumat, 18 Desember 2026 pukul 23.59 WIB**

Dokumen ini menggantikan bagian alur dan aturan di PRD lama yang ditandai **BERUBAH** di bagian 4. Bagian PRD lama yang tidak disebut di sini (keamanan login, mode demo, panel admin, aturan lokasi kunjungan, nomor nota global, pengaturan admin) **tetap berlaku**.

Rujukan pendamping:
- **Prototipe uji alur** (25 langkah, bisa diklik): https://claude.ai/artifact/C3T55dht5aJwd9nY83NiLV
- **PANDUAN-UIUX.md**: aturan visual dan komponen lengkap. Bagian 5 dokumen ini hanya ringkasannya.

Contoh data di seluruh dokumen sama dengan prototipe: **Dapur Bu Sri** (UMKM), **Kedai Dimas** (toko terdaftar, bayar tiap Jumat), dan **Warung Bu Yani** (toko mandiri, bayar tiap kunjungan).

---

## Ringkasan perubahan besar

1. **Tidak ada kontrak.** Toko memasang *syarat titip*, UMKM langsung menitip. Hanya titipan pertama ke sebuah toko yang perlu diterima toko.
2. **Semua yang tidak laku wajib dibawa pulang.** Rumusnya menjadi **laku = diantar − kembali**. Sisa awal, pembagian ke pengantaran tertua, dan beda retur/ditarik dihapus.
3. **Hitung per kunjungan, tagih sesuai jadwal toko**: tiap kunjungan, atau digabung per minggu pada hari tertentu.
4. **Chat di dalam aplikasi dihapus**, diganti tombol WhatsApp.
5. **Fitur baru**: akuntansi sederhana (UMKM dan toko), riwayat, foto nota toko mandiri dengan AI, saran produksi, dan penilaian toko/produk dari data nyata.

---

## 1. Peran dan tujuan utama

| Peran | Siapa | Tujuan utama di aplikasi | Perangkat |
| --- | --- | --- | --- |
| **Tamu** | Belum login | Melihat toko dan produk tanpa akun, lalu memutuskan untuk daftar | HP / laptop |
| **UMKM** | Pemilik usaha makanan/minuman | (1) Menemukan toko yang cocok. (2) Menitip barang. (3) Mencatat yang laku dan yang kembali. (4) Memastikan uang masuk. (5) Melihat laba dan menentukan jumlah produksi. | HP, sering satu tangan |
| **Toko terdaftar** | Pemilik toko/kantin/warung yang punya akun | (1) Memasang syarat titip. (2) Menerima titipan pertama. (3) Mengonfirmasi hitungan saat UMKM datang. (4) Membayar sesuai jadwal. (5) Melihat produk titipan yang paling laku. | HP / laptop kasir |
| **Toko mandiri** | Toko tanpa akun | Tidak memakai aplikasi. UMKM mencatat atas namanya, termasuk lewat foto nota. | — |
| **Admin** | Dibuat lewat SQL | Verifikasi KTP (centang biru), menindaklanjuti laporan, mengubah pengaturan | Laptop |
| **Juri (akun demo)** | Login dengan akun demo | Mengikuti alur contoh dan berganti peran lewat bilah Mode demo | Laptop, lalu HP |

---

## 2. Alur per tugas

Format setiap alur: **pemicu → langkah → hasil → kasus gagal**. Angka contoh berasal dari prototipe.

### A. Tamu melihat-lihat lalu mendaftar

1. Tamu membuka landing dan menekan **Lihat toko & produk**.
2. Katalog publik menampilkan tab **Toko** dan **Produk UMKM**. Kartu toko memuat foto (galeri), jarak, jam buka, komisi minimal, lama titip, jadwal bayar, dan centang biru bila terverifikasi.
3. Tamu menekan **Titip di sini** atau **Chat WhatsApp**, lalu diarahkan ke **Masuk/Daftar**. Setelah berhasil, ia dikembalikan ke toko yang sama.
4. **Daftar**: nama, nomor WhatsApp, email, kata sandi, lalu pilih peran (UMKM atau Toko). Peran tidak bisa diganti.
5. Lanjut ke profil awal sesuai peran (alur B atau C).

**Kasus gagal**

| Kasus | Perilaku |
| --- | --- |
| Email sudah terdaftar | Pesan di bawah kotak: "Email ini sudah punya akun. Masuk saja?" + tautan Masuk |
| Kata sandi < 8 karakter atau tanpa angka | Pesan di bawah kotak saat selesai mengetik |
| Nomor WA tidak valid | Pesan "Nomor WhatsApp harus diawali 08 atau 62". Disimpan dalam format 62… |
| Belum mengisi profil awal | Setiap halaman UMKM/toko mengarahkan kembali ke onboarding (aturan lama, tetap) |

### B. Onboarding UMKM

1. Isi nama usaha dan lama usaha (< 1 tahun, 1–2 tahun, > 2 tahun). **Omzet tidak ditanya.**
2. **Taruh pin di peta lebih dulu.** Kelurahan dan kota terisi otomatis lewat reverse geocoding (Nominatim/OSM).
3. Isi keterangan lokasi (opsional, maksimal 120 karakter).
4. Produk pertama boleh dilewati.
5. Akun otomatis mendapat label **Sedang Merintis**, lalu masuk ke Beranda UMKM.

**Kasus gagal**

| Kasus | Perilaku |
| --- | --- |
| Izin lokasi ditolak | Peta tetap bisa digeser manual. Ada kotak cari alamat. |
| Reverse geocoding gagal atau lambat > 5 detik | Kotak kelurahan dan kota bisa diisi manual |
| Belum menaruh pin | Tombol Selesai nonaktif, dengan keterangan "Taruh pin dulu" |

### C. Onboarding toko

1. Isi nama, jenis, alamat, pin (wajib), keterangan lokasi, dan foto (lebih dari satu: depan, rak, kasir).
2. Isi **syarat titip**: kategori yang diterima, **komisi minimal (%)**, **lama titip default (hari)**, **jadwal bayar** (tiap kunjungan, atau tiap minggu + hari), jam buka, hari buka, tipe pengunjung, dan kapasitas rak.
3. Saklar **Sedang menerima titipan** aktif secara default. Lalu masuk ke Beranda toko.

**Kasus gagal:** komisi di luar 0–100 atau lama titip < 1 hari ditampilkan sebagai error di bawah kotak.

### D. UMKM mengelola produk

1. Buka **Produk saya**, lalu **Tambah produk**.
2. Isi: foto (beberapa), nama, kategori, harga jual, **modal per unit** (hanya terlihat oleh UMKM), masa simpan (hari), PIRT, dan halal.
3. Produk bisa dinonaktifkan. Produk nonaktif tidak bisa dititip, tetapi barang yang sudah ada di rak tetap dihitung (aturan lama, tetap).

**Kasus gagal:** foto besar dikecilkan otomatis (WebP, lebar maksimal 1200 px); format foto yang tidak didukung ditolak dengan pesan.

### E. UMKM menitip ke toko terdaftar (titipan pertama)

1. **Cari toko**: hasil disaring dengan saran radius dari masa simpan produk (aturan lama, tetap). Bisa diurutkan berdasarkan jarak atau % laku.
2. Pilih toko, lalu tekan **Titip di sini**.
3. Form titip menampilkan syarat toko. Per produk, UMKM mengisi **jumlah** dan **harga setor**. Harga jual diambil dari produk.
4. Sistem memeriksa **harga setor ≤ harga jual × (1 − komisi minimal)**. Contoh: harga jual Rp10.000 dan komisi 20%, jadi harga setor maksimal Rp8.000.
5. Masa titip = **yang lebih pendek antara lama titip toko dan masa simpan produk**. Tanggal ambil sisa ditampilkan.
6. Tekan **Kirim titipan**. Statusnya menjadi *Menunggu diterima toko*, dan toko mendapat notifikasi.

**Kasus gagal**

| Kasus | Perilaku |
| --- | --- |
| Harga setor melebihi batas | Kotak merah + "Bagian toko hanya 15%. Harga setor maksimal Rp8.000." Tombol Kirim nonaktif. |
| Toko mematikan saklar menerima titipan | Tombol Titip di sini tidak muncul. Ada keterangan "Toko sedang tidak menerima titipan". |
| Kategori produk tidak diterima toko | Boleh dikirim dengan peringatan kuning untuk kedua pihak (aturan lama, tetap) |
| Produk nonaktif | Produk tidak muncul di pilihan |
| Sudah ada titipan pertama yang menunggu di toko yang sama | Tombol diganti "Menunggu jawaban toko" |
| Toko menolak | Status *Ditolak*, UMKM mendapat notifikasi. Boleh mengajukan lagi. |

### F. Toko menerima titipan pertama

1. Beranda toko menampilkan kartu **Titipan baru**: nama UMKM (+ label Merintis/centang biru), produk, jumlah, harga setor, dan bagian toko dalam %.
2. Toko menekan **Terima** atau **Tolak** (dengan dialog konfirmasi).
3. Bila diterima, hubungan UMKM–toko menjadi **aktif**. **Titipan berikutnya dari UMKM ini langsung tercatat tanpa persetujuan.**

### G. UMKM berkunjung: ambil sisa dan isi ulang (inti aplikasi)

Pemicu: masa titip habis. Beranda UMKM menampilkan kartu "Masa titip habis hari ini" dan tombol **Mulai kunjungan**.

1. Layar kunjungan menampilkan setiap produk yang ada di rak toko itu beserta **jumlah diantar**.
2. Per produk, UMKM mengisi **Kembali** dan **Tidak layak jual (dibuang)**. Kolom dibuang hanya terlihat oleh UMKM dan dipakai untuk menghitung rugi.
3. Sistem langsung menghitung: **laku = diantar − kembali**, % laku, dan tagihan = Σ (laku × harga setor).
   - Contoh: Keripik diantar 30, kembali 10 → laku 20 (67%) → 20 × 9.600 = Rp192.000.
   - Pisang diantar 15, kembali 3 → laku 12 → 12 × 8.000 = Rp96.000.
   - **Tagihan kunjungan Rp288.000.**
4. **Isi ulang**: jumlah baru per produk. Defaultnya sama dengan pengantaran sebelumnya, dengan harga setor terakhir.
5. Lokasi dan waktu direkam (status Sesuai lokasi / Di luar area / Lokasi tidak tersedia, aturan lama, tetap).
6. Tekan **Simpan & minta konfirmasi**. Toko mendapat notifikasi dan kartu di berandanya.
7. Kunjungan masuk ke tagihan sesuai jadwal toko (alur I atau J).

**Kasus gagal**

| Kasus | Perilaku |
| --- | --- |
| Kembali > diantar, atau bukan bilangan bulat ≥ 0 | "Jumlah kembali harus 0 sampai 30." Tombol Simpan nonaktif. |
| Dibuang > kembali | "Yang dibuang tidak boleh lebih dari yang kembali." |
| Kunjungan sebelumnya di toko yang sama masih *menunggu konfirmasi* atau *disanggah* | Kunjungan baru ditolak dengan pesan dan tautan ke kunjungan tersebut (aturan lama, tetap) |
| GPS gagal atau izin ditolak | Tetap tersimpan dengan status *Lokasi tidak tersedia* |
| Sinyal putus saat menyimpan | "Belum tersimpan karena sinyal terputus. Coba lagi; isianmu tidak hilang." Isian disimpan di memori halaman sampai berhasil. |
| Produk tidak punya barang di rak | Produk itu tidak ditampilkan dan tidak bisa diisi |
| Semua kembali (laku 0) | Tagihan Rp0 tetap terbit, lalu langsung lunas setelah dikonfirmasi (aturan lama, tetap) |

### H. Toko mengonfirmasi kunjungan

1. Kartu **Perlu konfirmasi sekarang** (bergaris kuning) menampilkan per produk diantar, kembali, dan laku, serta total tagihan.
2. **Sesuai**: kunjungan dikonfirmasi, stok rak diperbarui (barang lama nol, isi ulang menjadi barang di rak), dan kunjungan masuk ke tagihan.
3. **Ada yang tidak sesuai**: toko wajib mengisi alasan. Kunjungan menjadi *Disanggah*, UMKM merevisi, lalu toko mengonfirmasi ulang. Riwayat revisi (alasan, sebelum/sesudah, pelaku, waktu) disimpan (aturan lama, tetap).

### I. Pembayaran: jadwal **tiap kunjungan**

1. Setelah kunjungan dikonfirmasi, **satu tagihan terbit** (nomor NT-xxxx) berisi satu kunjungan.
2. Umumnya dibayar tunai di tempat: UMKM menekan **Uang tunai sudah diterima**, dialog konfirmasi muncul, lalu tagihan *Lunas*.
3. Bila toko membayar lewat transfer belakangan, alurnya sama dengan J langkah 2–4.

### J. Pembayaran: jadwal **tiap minggu** (contoh: Jumat)

1. Pada hari tagihan pukul 00.00 WIB, job harian menggabungkan **semua kunjungan terkonfirmasi yang belum ditagih** menjadi satu tagihan. Kunjungan yang dikonfirmasi pada hari tagihan itu **ditambahkan ke tagihan yang sama selama toko belum menandai bayar**. Setelah toko menandai bayar, kunjungan berikutnya masuk ke tagihan minggu depan.
   - Contoh: Senin laku 20 (Rp192.000) + Rabu laku 13 (Rp124.800) = tagihan Jumat **Rp316.800**.
2. Toko menekan **Sudah saya bayar** (transfer atau tunai, bukti opsional). Status menjadi *Dibayar menurut toko*.
3. UMKM menekan **Uang sudah diterima** (status *Lunas*, final) atau **Belum diterima** (alasan opsional, maksimal 500 huruf; status *Pembayaran bermasalah*, diselesaikan lewat WhatsApp).
4. Bila UMKM tidak merespons selama 7 hari, tagihan otomatis lunas. Pengingat dikirim pada hari ke-3 dan ke-6 (aturan lama, tetap).

**Kasus gagal**

| Kasus | Perilaku |
| --- | --- |
| Lewat hari tagihan dan belum ditandai bayar | Status *Terlambat*. Notifikasi Setoran terlambat dikirim ke toko dan UMKM sekali, H+1. |
| Status Pembayaran bermasalah lewat jatuh tempo | Tidak ditampilkan terlambat (aturan lama, tetap) |
| Minggu tanpa kunjungan terkonfirmasi | Tidak ada tagihan yang terbit |
| Bayar sebagian | Tidak didukung; pembayaran selalu penuh (aturan lama, tetap) |

### K. Toko mandiri: catat lewat foto nota (fitur AI)

**Persiapan (sekali):** UMKM menambah **toko mandiri** (nama, nama pemilik, WA, alamat, pin opsional, catatan) beserta harga setor per produk dan jadwal bayar. Datanya privat milik UMKM.

**Mengantar:** UMKM mencatat pengantaran (produk, jumlah). Tidak ada persetujuan toko.

**Mencatat kunjungan:**
1. Di Beranda UMKM, tekan **Catat dari foto nota** pada kartu toko mandiri.
2. Ambil atau unggah foto nota. **Bentuk notanya bebas**: nota kontan, buku tulis, sobekan kertas, atau struk.
3. Server mengirim foto ke model vision bersama konteks: daftar produk UMKM, harga, dan jumlah diantar pada kunjungan itu. Server juga menyertakan **pola nota toko ini** bila sudah pernah tersimpan.
4. Model mengembalikan JSON dengan bentuk tetap, per baris: teks tertulis, produk_id, jumlah, `arti_jumlah` (laku/kembali/diantar/tidak_jelas), harga dan subtotal tertulis, serta tingkat keyakinan.
5. **Sistem yang menghitung, bukan model**: kembali = diantar − laku (atau sebaliknya), dan tagihan memakai harga setor di sistem. Lalu pengecekan silang: laku ≤ diantar, dan subtotal tertulis = jumlah × harga.
6. Form terisi otomatis. Baris yang keyakinannya rendah atau gagal dicek silang ditandai **kuning** dan harus dipilih atau diperbaiki UMKM. Contoh: "Pisang ckl 11", angka 11 itu laku atau kembali?
7. UMKM menekan **Simpan kunjungan**. Pilihan UMKM disimpan sebagai **pola nota toko ini**, dan foto disimpan sebagai bukti.
8. Tagihan terbit sesuai jadwal toko mandiri. Biasanya tunai di tempat, lalu UMKM menekan **Uang tunai sudah diterima**.

**Kasus gagal**

| Kasus | Perilaku |
| --- | --- |
| Foto buram atau model menjawab tidak terbaca | "Nota tidak terbaca. Foto ulang atau isi manual." Form manual tetap tersedia. |
| Nama di nota tidak cocok dengan produk mana pun | Baris kuning dengan pilihan produk dari daftar |
| API AI gagal atau timeout > 20 detik | Pesan + tombol Coba lagi + tombol Isi manual |
| Angka hasil baca tidak masuk akal | Ditandai kuning dan tidak bisa disimpan sebelum diperbaiki |

**Wajib keamanan:**
- Kunci API hanya ada di server.
- Output model divalidasi terhadap skema dan tidak pernah dijalankan atau dirender sebagai HTML.
- Teks dari nota diperlakukan sebagai data, bukan instruksi.
- Kunjungan dari foto nota **tidak dihitung** dalam penilaian publik, karena hanya dicatat sepihak.

### L. Saran produksi

1. Beranda UMKM menampilkan saran per produk untuk hari ini: total dan rinciannya per toko yang jadwal ambil sisanya hari ini.
2. Rumus per toko: **rata-rata laku pada hari yang sama dalam 4 minggu terakhir × 1,1** (cadangan 10%), dibulatkan.
   - Contoh: (18 + 22 + 20 + 24) ÷ 4 = 21, lalu 21 × 1,1 ≈ 23.
3. Bila datanya kurang dari 3 kunjungan, tampilkan "Saran muncul setelah 3 kali kunjungan. Sejauh ini: n dari 3."

### M. Toko mengajak UMKM menitip (fitur lama, disederhanakan)

1. Di **Cari produk**, toko menekan **Ajak titip** pada sebuah produk, dengan pesan opsional (maksimal 300 karakter).
2. UMKM mendapat notifikasi. Bila dibuka, form titip (alur E) sudah terisi toko dan produknya.
3. Batas anti-spam lama tetap berlaku: satu ajakan menunggu per pasangan, kedaluwarsa 14 hari, jeda 7 hari setelah ditolak.

### N. Mengakhiri hubungan dengan toko

1. Dari detail toko, tekan **Akhiri kemitraan** (dialog konfirmasi).
2. Hanya bisa bila **barang di rak = 0 dan semua tagihan lunas**. Bila belum, tombol nonaktif dengan keterangan apa yang masih tersisa.
3. Riwayat tetap tersimpan, dan UMKM boleh menitip lagi nanti (dimulai lagi dari titipan pertama).

### O. Verifikasi KTP (centang biru)

Alurnya sama dengan PRD lama (unggah KTP, diperiksa admin, foto dihapus setelah diputuskan). Yang berubah: centang biru **hanya menaikkan urutan** di katalog dan hasil cari, tanpa fitur tambahan.

---

## 3. Daftar halaman

Keterangan: **Tombol utama** = satu tombol hijau di layar itu. → = tujuan setelah ditekan.

### 3.1 Publik

| Halaman | Isi | Tombol utama → tujuan | Tombol/tautan lain |
| --- | --- | --- | --- |
| Landing `/` | Judul, penjelasan singkat, 4 langkah cara kerja | **Lihat toko & produk** → Katalog | Daftar → Daftar · Masuk → Masuk |
| Katalog `/jelajah` | Tab Toko / Produk UMKM, cari, filter (jarak, buka sekarang, jadwal bayar, kategori). Kartu toko dengan galeri foto, jam buka, syarat, % laku, centang biru. | Kartu → Detail toko / Detail produk | Daftar (banner bawah) |
| Detail toko `/toko/:id` | Galeri, alamat sampai kelurahan + keterangan lokasi, jam buka, syarat titip, penilaian (% laku, ketepatan bayar, UMKM yang bertahan) atau "Belum cukup data" | **Titip di sini** → Masuk (tamu) / Form titip (UMKM) | Chat WhatsApp (khusus yang sudah login) · Laporkan (khusus yang sudah login) |
| Detail produk / profil UMKM `/umkm/:id` | Galeri produk, harga jual, masa simpan, PIRT/halal, penilaian produk (% laku, laku per minggu, toko yang lanjut) | **Ajak titip** (toko yang login) → kirim ajakan | Chat WhatsApp · Laporkan |
| Masuk `/masuk` | Email, kata sandi | **Masuk** → beranda sesuai peran (atau halaman asal) | Lupa sandi · Daftar |
| Daftar `/daftar` | Nama, WA, email, sandi, pilih peran | **Lanjut ke profil usaha/toko** → Onboarding | Masuk |
| Onboarding UMKM | Nama usaha, lama usaha, peta → kelurahan/kota otomatis → keterangan, produk pertama (opsional) | **Selesai** → Beranda UMKM | Lewati produk |
| Onboarding toko | Profil + syarat titip + foto | **Selesai** → Beranda toko | — |

### 3.2 UMKM

Menu bawah (HP) / sidebar (laptop): **Beranda · Cari toko · Tagihan · Laporan · Riwayat**. Produk saya, Toko mandiri, Profil, dan Notifikasi ada di menu akun.

| Halaman | Isi | Tombol utama → tujuan | Lain |
| --- | --- | --- | --- |
| Beranda | Perlu tindakan (masa titip habis, kunjungan disanggah), saran produksi, uang belum diterima, kartu toko mandiri | **Mulai kunjungan** → Kunjungan · **Catat dari foto nota** → Foto nota | Kartu piutang → Tagihan |
| Cari toko | Produk yang dicari + saran radius, filter, daftar/peta toko | Kartu → Detail toko | Titip di sini → Form titip |
| Form titip `/titip/:tokoId` | Syarat toko, per produk: jumlah + harga setor (cek komisi langsung), masa titip & tanggal ambil | **Kirim titipan** → Beranda (pesan "Terkirim") | Batal |
| Kunjungan `/kunjungan/:tokoId` | Per produk: diantar, Kembali, Tidak layak jual; laku, %, tagihan langsung; isi ulang | **Simpan & minta konfirmasi** → Detail kunjungan (menunggu) | — |
| Foto nota `/toko-mandiri/:id/nota` | Foto, hasil baca AI per baris, baris kuning, total | **Simpan kunjungan** → Tagihan | Foto ulang · Isi manual |
| Tagihan | Tab Belum lunas / Lunas; kartu tagihan dengan chip status dan rincian kunjungan | **Uang sudah diterima** / **Uang tunai sudah diterima** → dialog → Lunas | Belum diterima · Kartu → Detail tagihan |
| Detail tagihan `/tagihan/:no` | Nomor NT, linimasa status (terbit → dikonfirmasi → dibayar menurut toko → lunas, dengan pelaku dan waktu), kunjungan yang tercakup → pengantaran asal, bukti | Sama dengan kartu | Bagikan (WA) · Cetak/PDF |
| Laporan | Periode; laba bersih, % laku; paling laku/sepi; tabel keuangan; per produk; per toko; barang di rak | **+ Catat pengeluaran** → form pengeluaran | Ganti periode |
| Riwayat | Tab Pengantaran / Penjualan / Pembayaran / Biaya; filter toko, produk, bulan; item → detail | — | Muat lagi |
| Produk saya | Daftar produk + saklar aktif | **Tambah produk** → Form produk | Edit |
| Toko mandiri | Daftar toko mandiri + harga setor + jadwal bayar | **Tambah toko mandiri** → form | Catat pengantaran |

### 3.3 Toko terdaftar

Menu bawah / sidebar: **Beranda · Syarat titip · Laporan · Riwayat**. Cari produk, Profil, dan Notifikasi ada di menu akun (di laptop juga tampil di sidebar).

| Halaman | Isi | Tombol utama → tujuan | Lain |
| --- | --- | --- | --- |
| Beranda | Perlu konfirmasi sekarang, Titipan baru, Setoran (jatuh tempo terdekat), titipan di rak + tanggal habis | **Sesuai** / **Terima** / **Sudah saya bayar** (tergantung kartu) | Ada yang tidak sesuai · Tolak |
| Syarat titip | Saklar menerima titipan, komisi minimal, lama titip, jadwal bayar + hari, kategori, jam & hari buka, tipe pengunjung, kapasitas, galeri foto, lokasi | **Simpan syarat** | — |
| Cari produk | Katalog produk UMKM + bagian Sedang Merintis + penilaian produk | Kartu → Detail produk | Ajak titip · Laporkan |
| Laporan titipan | Periode; laba titipan, hutang ke UMKM; tabel keuangan; per produk titipan (laku, % laku, bagian toko); titipan di rak | **+ Catat pengeluaran** | — |
| Riwayat | Tab Titipan masuk / Kunjungan / Pembayaran | — | Item → detail |

### 3.4 Lain-lain (tetap dari PRD lama)

Notifikasi, Profil akun, Panel admin (`/admin/verifikasi`, `/admin/laporan`, `/admin/pengaturan`), bilah **Mode demo** dengan tombol "Lihat sebagai Toko/UMKM".

---

## 4. Aturan bisnis yang BERUBAH (lama → baru)

| No | Topik | PRD lama | Baru |
| --- | --- | --- | --- |
| 1 | Akses tanpa login | Semua halaman perlu login kecuali landing dan tautan nota | Katalog, detail toko, dan detail produk bisa dilihat tamu. Login diperlukan untuk titip, ajak titip, Chat WhatsApp, dan lapor. |
| 2 | Isian profil awal UMKM | Lama usaha + **rentang omzet** | **Omzet dihapus.** Lama usaha tetap. |
| 3 | Urutan lokasi | Kelurahan, kota, pin, keterangan | **Pin dulu**, kelurahan/kota otomatis dari pin, lalu keterangan |
| 4 | Kesepakatan | Kontrak berversi, usulan balasan, Setujui/Tolak per versi | **Kontrak dihapus.** Toko memasang syarat titip. Titipan pertama perlu Terima/Tolak, berikutnya langsung tercatat. |
| 5 | Komisi | Hanya informasi | **Komisi minimal mengikat**: harga setor ≤ harga jual × (1 − komisi). Bila dilanggar, titipan tidak bisa dikirim. |
| 6 | Jangka waktu | Tidak ada masa titip; barang tinggal di rak sampai hitung sisa | **Masa titip** = min(lama titip toko, masa simpan produk). Tanggal ambil sisa wajib. |
| 7 | Hitungan | terjual = sisa awal + diantar − sisa akhir − retur − ditarik | **laku = diantar − kembali.** Semua sisa dibawa pulang setiap kunjungan, tanpa sisa awal. |
| 8 | Retur vs ditarik | Dua kolom berbeda | Dilebur menjadi **Kembali**. Ada kolom privat UMKM **Tidak layak jual (dibuang)** untuk menghitung rugi. |
| 9 | Pembagian ke pengantaran | Barang keluar diambil dari pengantaran tertua (FIFO), sisa dari terbaru | **Dihapus.** Setiap kunjungan menutup semua pengantaran yang ada di rak. |
| 10 | Harga terkunci | Dari versi kontrak saat diantar | **Dari pengantaran itu sendiri** (harga setor yang diisi saat titip/isi ulang) |
| 11 | Nota | Satu hitung sisa = satu nota | **Kunjungan** (hitungan) dipisah dari **tagihan** (penagihan). Satu tagihan berisi ≥ 1 kunjungan. Nomor NT-xxxx per tagihan, tetap urutan global. |
| 12 | Jatuh tempo | Bayar saat kunjungan / H+X / tanggal tetap | **Jadwal bayar toko**: tiap kunjungan, atau tiap minggu pada hari tertentu. Tagihan mingguan terbit di hari itu dan menggabungkan semua kunjungan terkonfirmasi yang belum ditagih. |
| 13 | Chat | Chat di dalam aplikasi per pengajuan + notifikasi Pesan baru | **Dihapus.** Tombol `wa.me/62…` dengan pesan terisi, khusus yang sudah login. Notifikasi Pesan baru dihapus. |
| 14 | Modal | Disimpan untuk menghitung untung per bungkus | Tetap, dan **dipakai untuk akuntansi**: HPP, laba kotor, rugi dibuang, laba bersih. Hanya terlihat oleh UMKM. |
| 15 | Laporan | Tidak ada laporan keuangan | **Baru.** UMKM: pendapatan, HPP, laba kotor, rugi dibuang, pengeluaran manual, laba bersih, piutang, per produk, per toko. Toko: penjualan titipan, wajib setor, laba titipan, pengeluaran, hutang, per produk titipan. |
| 16 | Riwayat | Tersebar | **Baru.** Halaman Riwayat per peran dengan tab. Setiap tagihan bisa ditelusuri ke kunjungan dan pengantarannya. |
| 17 | Label Sedang Merintis | Diberi bila ≥ 2 dari 3 syarat terpenuhi | **Semua UMKM baru mendapat label.** Hilang bila ≥ 2 dari 3 kondisi terlampaui (usaha > 2 tahun, omzet > Rp25 juta/bulan, toko aktif ≥ 5) atau setelah 90 hari. **Tidak bisa didapat lagi.** |
| 18 | Omzet untuk label | Dari isian onboarding | **Dihitung dari pendapatan tercatat 30 hari terakhir** |
| 19 | Centang biru | Lencana Terverifikasi di beberapa tempat | Tetap, dan **menaikkan urutan** di katalog dan hasil cari |
| 20 | Reputasi | Ketepatan setor (toko) dan tingkat laku (UMKM); rumus masih terbuka | **Toko**: % laku gabungan (Σ laku ÷ Σ diantar), ketepatan bayar, UMKM yang bertahan (≥ 3 kunjungan). **Produk**: % laku, laku per minggu per toko, toko yang lanjut, % laku di toko sejenis, ketepatan ambil sisa. Data minimal 5 kunjungan dalam 90 hari dan minimal 3 UMKM untuk angka toko; bila kurang, "Belum cukup data". |
| 21 | Data toko mandiri di reputasi | Transaksi lewat tautan dikecualikan | Tetap dikecualikan, termasuk data hasil foto nota |
| 22 | Pencatatan toko mandiri | UMKM mengisi manual; toko mandiri mengonfirmasi lewat tautan tanpa login | **Foto nota dibaca AI**, diperiksa UMKM, dan foto disimpan sebagai bukti. Tautan tanpa login: lihat bagian 6. |
| 23 | Saran produksi | Tidak ada | **Baru.** Rata-rata laku hari yang sama 4 minggu × 1,1; minimal 3 kunjungan. |
| 24 | Foto | Satu foto produk dan satu foto depan toko | **Galeri** (beberapa foto) untuk produk dan toko |
| 25 | Persen laku | Tidak ditampilkan | Ditampilkan di kunjungan, laporan, riwayat, dan kartu toko/produk |
| 26 | Notifikasi | Ajakan, pengajuan, persetujuan kontrak, hitungan, jatuh tempo, kedaluwarsa, pesan baru | Ajakan, **titipan pertama masuk/diterima/ditolak**, **kunjungan perlu konfirmasi/disanggah**, tagihan terbit, jatuh tempo, terlambat, pembayaran, pengingat lunas otomatis. **Dihapus:** persetujuan kontrak dan pesan baru. Kedaluwarsa: lihat bagian 6. |

Yang **tidak berubah**: peran dipilih sekali, login email + sandi, status lokasi kunjungan dan verifikasi lokasi toko, kunjungan berurutan, nota Rp0 langsung lunas saat dikonfirmasi, pembayaran selalu penuh, lunas otomatis 7 hari, panel admin, mode demo, dan pengaturan admin.

---

## 5. Arahan visual (ringkas)

Rincian lengkap dan alasannya ada di **PANDUAN-UIUX.md**. Semua nilai ditulis sebagai token (variabel CSS/Tailwind). Tidak boleh ada nilai yang ditulis langsung di komponen.

### 5.1 Warna

```css
:root{
  --bg:#F6F3EC;          /* latar halaman */
  --surface:#FFFFFF;     /* kartu, kotak isian, menu */
  --ink:#1C2B22;         /* teks utama (13,4:1) */
  --ink-2:#4E5E54;       /* teks pendukung (6,2:1) */
  --ink-3:#5B6B61;       /* keterangan kecil (5,1:1) */
  --primary:#1E6B45;     /* tombol utama, tautan (putih di atasnya 6,5:1) */
  --primary-dark:#154D32;/* hover, cincin fokus */
  --primary-soft:#E3F0E8;
  --border:#E2DDD2;      /* garis dekoratif saja */
  --border-input:#8A8373;/* garis kotak isian (3,8:1) */
  --danger:#B42318;      /* error (6,6:1) */
  --accent:#E8A33D;      /* label Sedang Merintis, teks #3D2600 */
}
```

| Status | Latar | Teks |
| --- | --- | --- |
| Menunggu konfirmasi | `#FDF0D5` | `#7A4B00` |
| Belum dibayar | `#F0ECE2` | `#3D4A41` |
| Dibayar menurut toko | `#E4EEFA` | `#1A3F70` |
| Lunas | `#E3F0E8` | `#154D32` |
| Terlambat / Bermasalah | `#FDECEA` | `#8A1C12` (+ ikon untuk Bermasalah) |

**Jangan** memakai `#D8D2C4` untuk garis kotak isian (hanya 1,5:1), dan **jangan** memakai kuning sebagai cincin fokus.

### 5.2 Huruf

- **Plus Jakarta Sans** saja (Google Fonts, OFL; catat di ASET.md).
- Lima ukuran: **12 / 14 / 16 / 20 / 28 px**. Isi kotak isian minimal 16 px.
- Angka uang memakai `tabular-nums`. Huruf kapital hanya di awal kalimat.

### 5.3 Tombol dan kotak isian

- **Utama**: latar `--primary`, teks putih, tinggi 48 px, sudut 12 px. **Satu per layar.** Di HP menempel di bawah pada halaman formulir.
- **Kedua**: latar putih, garis `--border-input`, teks `--ink`.
- **Teks**: tanpa latar, teks `--primary`.
- **Bahaya**: teks/garis `--danger`.
- Tombol nonaktif selalu disertai alasan tertulis di dekatnya. Saat diproses, loading tampil di dalam tombol.
- Label berupa kata kerja + benda: "Simpan kunjungan", bukan "OK".
- Kotak isian angka: `<input type="text" inputmode="numeric" pattern="[0-9]*">`. Untuk jumlah barang, tambahkan tombol − dan + (48 × 48 px). Label selalu di atas kotak, dan error di bawahnya (merah + ikon).

### 5.4 Tata letak

- Spasi kelipatan 8. Kartu: latar putih, sudut 16 px, padding 16 px, **tanpa bayangan**.
- **HP < 600 px**: satu kolom, menu bawah dengan ikon + label.
- **Laptop ≥ 1024 px**: sidebar kiri, konten maksimal 1200 px, daftar dan detail berdampingan, laporan dua kolom, formulir maksimal 560 px.
- Setiap layar inti dicek di **390 × 844** dan **1366 × 768**.

### 5.5 Contoh halaman

**Kunjungan (HP):**

```
┌───────────────────────────────┐
│ ← Kunjungan · Kedai Dimas     │
│ Kam 17 Des · Sesuai lokasi    │
├───────────────────────────────┤
│ Keripik Tempe   diantar 30    │
│ Kembali        Tidak layak    │
│ [ − 10 + ]     [ − 4 + ]      │
│ Laku 20 · 67%  ███████░░░     │
├───────────────────────────────┤
│ Pisang Coklat   diantar 15    │
│ …                             │
├───────────────────────────────┤
│ Tagihan kunjungan  Rp288.000  │
├───────────────────────────────┤
│ [ Simpan & minta konfirmasi ] │  ← tombol utama, menempel di bawah
└───────────────────────────────┘
```

**Beranda UMKM (laptop):**

```
┌──────────┬───────────────────────────────────────────────┐
│ TitipJual│ Halo, Dapur Bu Sri  [Sedang Merintis]         │
│          ├───────────────────────┬───────────────────────┤
│ Beranda  │ Perlu tindakan        │ Saran produksi hari ini│
│ Cari toko│ ▸ Kedai Dimas: masa   │ Keripik Tempe  35     │
│ Tagihan  │   titip habis hari ini│ Pisang Coklat  14     │
│ Laporan  │   [Mulai kunjungan]   ├───────────────────────┤
│ Riwayat  │ ▸ Warung Bu Yani      │ Uang belum diterima   │
│          │   [Catat foto nota]   │ Rp316.800 · 1 tagihan │
│ ──────── │                       │                       │
│ Produk   │                       │                       │
│ Akun     │                       │                       │
└──────────┴───────────────────────┴───────────────────────┘
```

Tampilan lengkap setiap layar bisa dilihat di prototipe uji alur.

---

## 6. Hal yang belum diputuskan

Kolom "Usulan sementara" boleh dipakai programmer kalau belum ada jawaban sebelum mengerjakan bagian itu. Hasilnya dicatat sebagai tafsiran teknis.

| No | Pertanyaan | Usulan sementara | Berdampak pada |
| --- | --- | --- | --- |
| 1 | Saat isi ulang, bolehkah UMKM mengubah harga setor tanpa persetujuan toko? | Boleh, selama tetap lolos komisi minimal. Perubahan ditampilkan di kartu konfirmasi kunjungan toko. | Kunjungan, konfirmasi toko |
| 2 | Bila toko mengubah komisi minimal atau lama titip, apakah titipan yang sedang di rak ikut berubah? | Tidak. Berlaku untuk pengantaran berikutnya. Isi ulang yang melanggar komisi baru harus diperbaiki dulu. | Syarat titip, form titip |
| 3 | Tautan nota tanpa login untuk toko mandiri: tetap ada aksi (konfirmasi/sanggah/tandai bayar) atau hanya untuk dilihat? | Hanya untuk dilihat dan dibagikan lewat WA. Bukti sudah ada dari foto nota. Ini menghemat banyak pekerjaan. | Halaman tautan nota, token tautan |
| 4 | Peringatan kedaluwarsa (H-2) masih perlu, padahal masa titip ≤ masa simpan? | Diganti **pengingat masa titip habis** untuk UMKM (H-1 dan hari H) dan toko (hari H) | Job notifikasi |
| 5 | Masa titip habis pada hari toko tutup | Dimajukan ke hari buka terakhir sebelumnya | Hitung tanggal ambil sisa |
| 6 | Apakah harga jual dari UMKM mengikat toko? | Ya untuk laporan. Toko tidak bisa mengisi harga jual sendiri. Laporan toko diberi judul "Laporan titipan". | Laporan toko |
| 7 | Pembayaran mingguan: kunjungan yang dikonfirmasi pada hari tagihan | Ditambahkan ke tagihan hari itu selama toko belum menandai bayar; setelahnya masuk tagihan minggu depan (sudah dipakai di alur J) | Job tagihan |
| 8 | Angka penilaian toko/produk sudah final? (minimal 5 kunjungan, 90 hari, 3 UMKM) | Ya, dan disimpan sebagai pengaturan admin | Kartu toko/produk, pengaturan |
| 9 | Model AI untuk baca nota dan batas pemakaian | Satu model vision dengan keluaran JSON terstruktur; maksimal 30 foto per UMKM per hari untuk demo | Biaya, rate limit |
| 10 | Cadangan saran produksi 10% dan "hari yang sama 4 minggu" | Disimpan sebagai pengaturan admin | Saran produksi |
| 11 | Hubungan yang diakhiri lalu menitip lagi: perlu diterima toko lagi? | Ya, dianggap titipan pertama lagi | Alur E/N |
| 12 | Pengeluaran manual: kategori bebas atau tetap? | Tetap: Bensin/transport, Kemasan, Bahan, Lainnya (wajib catatan) | Form pengeluaran, laporan |
| 13 | Halaman Cari toko memakai peta atau hanya daftar di HP? | Daftar dulu; peta lewat tombol "Lihat peta" | Cari toko |

**Sudah terjawab** dari daftar terbuka PRD lama:
- Rumus reputasi: lihat aturan 20.
- Nota Rp0 dan reputasi UMKM: % laku = Σ laku ÷ Σ diantar, jadi kunjungan dengan laku 0 otomatis dihitung dengan benar. Migrasi reputasi lama perlu disesuaikan, berkoordinasi dengan Gilbert.
- Jatuh tempo tanggal tetap: tidak dipakai lagi (aturan 12).
