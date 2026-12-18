# Panduan UI/UX TitipJual

Versi 1 · 14 Desember 2026 · acuan bersama tim untuk desain dan kode

Dokumen ini menjelaskan tampilan dan pengalaman yang diinginkan untuk TitipJual. Isinya diambil dari panduan yang sudah teruji (Nielsen Norman Group, Laws of UX, WCAG 2.2, Material Design, Google web.dev, GOV.UK Design System, Baymard), lalu disaring: yang dipakai hanya yang cocok untuk pengguna dan alur TitipJual. Setiap aturan disertai alasan dan contoh penerapannya.

Alur aplikasi mengikuti prototipe "Uji alur TitipJual". Dokumen ini mengatur **bagaimana alur itu tampil dan terasa**.

---

## 0. Sepuluh aturan utama

Kalau hanya sempat membaca satu bagian, baca ini.

1. **Satu layar, satu tugas, satu tombol utama.** Tombol utama besar, berwarna hijau, dan berada di bawah layar HP.
2. **Beranda menjawab "hari ini aku harus apa?"** Isinya agenda, tugas yang menunggu, dan uang yang belum diterima. Grafik ada di halaman Laporan.
3. **Pakai bahasa pengguna.** "Uang belum diterima", bukan "piutang outstanding". Lihat daftar istilah di bagian 10.
4. **Hitungan langsung terlihat.** Begitu angka diisi, hasil (laku, persen, tagihan) langsung berubah di layar yang sama.
5. **Cegah salah isi sebelum terjadi.** Batasi angka yang mustahil, isi otomatis yang sudah diketahui sistem, dan jelaskan kenapa tombol mati.
6. **Status selalu terlihat dan konsisten.** Satu status = satu warna + satu teks yang sama di semua layar.
7. **Target sentuh minimal 44 px, idealnya 48 px.** Jarak antartombol minimal 8 px.
8. **Laptop punya tata letak sendiri.** Menu bawah menjadi sidebar, isi dibatasi lebarnya, daftar dan detail berdampingan.
9. **Tidak ada layar kosong yang membingungkan.** Saat memuat: skeleton. Saat belum ada data: jelaskan dan beri tombol langkah berikutnya.
10. **Semua angka bisa ditelusuri.** Dari tagihan bisa dibuka kunjungannya, dan dari kunjungan bisa dibuka pengantarannya.

---

## 1. Untuk siapa kita mendesain

| Pengguna | Perangkat utama | Situasi pemakaian | Yang paling dibutuhkan |
| --- | --- | --- | --- |
| Pemilik UMKM | HP Android, sering satu tangan | Di jalan atau di depan rak toko, sambil membawa barang, sinyal kadang lemah | Mencatat kunjungan dengan cepat, tahu uang yang belum masuk, tahu harus produksi berapa |
| Pemilik toko | HP atau laptop di meja kasir | Di sela melayani pembeli | Mengonfirmasi hitungan dengan sekali lihat, tahu kapan harus membayar |
| Toko mandiri | Tidak memakai aplikasi | Menulis di nota kertas | Tidak ada; datanya dicatat UMKM lewat foto nota |
| Juri lomba | Laptop, lalu dicoba di HP | Menilai dalam waktu singkat | Alur jelas, tampilan rapi dan konsisten, cepat dimuat |

Konteks Indonesia mendukung pendekatan mobile-first. Survei APJII 2025 mencatat 83,39% pengguna internet mengakses lewat smartphone. Survei yang sama mencatat 40,77% warga yang belum terhubung internet tidak tahu cara memakai perangkatnya, jadi kesederhanaan bukan pilihan gaya, melainkan kebutuhan.

Bobot penilaian lomba: UI/UX 25% (navigasi, kenyamanan, konsistensi tata letak, warna, dan tipografi) dan fungsionalitas serta kinerja 30% (lancar, tanpa bug fatal, cepat, responsif).

---

## 2. Prinsip yang dipakai dan penerapannya

### 2.1 Heuristik usability Nielsen (dipilih yang paling relevan)

| Prinsip | Intinya | Penerapan di TitipJual |
| --- | --- | --- |
| Status sistem terlihat | Pengguna selalu tahu apa yang sedang terjadi, dengan umpan balik secepat mungkin | Chip status di setiap nota. Hasil hitung tampil langsung saat angka diisi. Setelah menyimpan muncul pesan singkat, misalnya "Kunjungan tersimpan, menunggu konfirmasi toko". |
| Bahasa dunia nyata | Pakai kata dan konsep yang dikenal pengguna, bukan istilah internal | "Barang kembali", "Uang sudah diterima", "Bayar tiap Jumat". Istilah akuntansi selalu disertai penjelasan sehari-hari. |
| Kendali dan kebebasan | Pengguna butuh jalan keluar yang jelas saat salah tekan | Tombol Kembali dan Batal selalu ada. Hitungan yang disanggah toko bisa direvisi. Aksi final (Uang sudah diterima, Akhiri kemitraan) memakai dialog konfirmasi. |
| Konsisten dan standar | Kata, warna, dan posisi yang sama harus berarti hal yang sama | Token warna, satu jenis kartu, satu jenis tombol utama. Menu bawah di semua layar utama. |
| Mencegah error | Lebih baik mencegah daripada menampilkan pesan error | Harga setor dibatasi komisi minimal toko. Jumlah kembali tidak bisa melebihi jumlah diantar. Harga dan produk terisi otomatis. |
| Mengenali, bukan mengingat | Kurangi hal yang harus diingat pengguna | Form kunjungan sudah menampilkan jumlah diantar. Harga jual diambil dari data produk. Pilihan memakai chip, bukan ketikan bebas. |
| Estetis dan minimalis | Setiap informasi tambahan bersaing dengan informasi penting | Beranda hanya berisi yang perlu ditindaklanjuti hari ini. Detail lengkap ada di Riwayat dan Laporan. |
| Membantu pulih dari error | Pesan error jelas, dalam bahasa biasa, dan memberi solusi | "Jumlah kembali harus 0 sampai 30", bukan "Input tidak valid". |

### 2.2 Laws of UX

| Hukum | Intinya | Penerapan |
| --- | --- | --- |
| Hukum Fitts | Target yang besar dan dekat lebih cepat dan mudah ditekan | Tombol utama selebar layar HP, tinggi 48 px, di bawah. |
| Hukum Hick | Makin banyak pilihan, makin lama memutuskan | Satu tombol utama per layar. Menu bawah maksimal 5 item. Form panjang dipecah menjadi langkah. |
| Hukum Jakob | Pengguna berharap aplikasi baru bekerja seperti aplikasi yang sudah biasa mereka pakai | Pola yang sudah dikenal: menu bawah seperti aplikasi ojek dan bank, tombol Chat WhatsApp, chip status seperti marketplace. |
| Ambang Doherty | Produktivitas naik ketika sistem merespons di bawah sekitar 400 ms | Tombol langsung berubah saat ditekan (warna atau loading). Hitung ulang dilakukan di sisi klien, tanpa menunggu server. |

### 2.3 Zona jempol

Pengamatan Steven Hoober terhadap 1.333 orang menemukan 49% memegang HP dengan satu tangan, 36% memegang dengan satu tangan dan mengetuk dengan tangan lain, dan 15% memakai dua tangan. Sebagian besar sentuhan dilakukan dengan jempol, dan area yang paling nyaman dijangkau adalah bagian bawah dan tengah layar.

Penerapan:
- Aksi utama dan menu berada di bagian bawah.
- Informasi untuk dibaca berada di atas.
- Aksi yang jarang dipakai atau berbahaya (hapus, akhiri kemitraan) tidak diletakkan di zona jempol utama, supaya tidak tertekan tanpa sengaja.

---

## 3. Yang sengaja tidak dipakai

| Tidak dipakai | Gantinya | Alasan |
| --- | --- | --- |
| Menu hamburger di HP | Menu bawah 4–5 item dengan ikon dan label | Menu tersembunyi jarang dibuka, dan pojok atas sulit dijangkau jempol |
| Carousel onboarding berlembar-lembar | Petunjuk di tempat dan layar kosong yang memberi arah | Bantuan dalam konteks lebih berguna daripada tutorial yang harus dihafal |
| Grafik rumit di beranda | Angka besar + satu baris keterangan | Pemilik UMKM butuh jawaban, bukan analisis |
| Chat di dalam aplikasi | Tombol Chat WhatsApp | Sudah diputuskan. Pengguna sudah terbiasa dengan WhatsApp. |
| Dialog bertumpuk | Satu dialog, hanya untuk aksi final | Dialog yang terlalu sering membuat pengguna menekan OK tanpa membaca |
| `<input type="number">` | `type="text" inputmode="numeric" pattern="[0-9]*"` | Lihat bagian 5.2 |
| Placeholder sebagai pengganti label | Label selalu terlihat di atas kotak isian | Placeholder hilang saat mengetik, sehingga pengguna lupa kotak itu untuk apa |
| Status yang dibedakan hanya dengan warna | Warna + teks (+ ikon bila perlu) | Pengguna buta warna tidak bisa membedakannya |
| Spinner di tengah layar kosong | Skeleton berbentuk isi halaman | Lihat bagian 8 |
| Ikon tanpa label | Ikon + teks | Ikon yang jelas bagi tim belum tentu jelas bagi pengguna |

---

## 4. Fondasi visual (design token)

Semua nilai di bawah ditulis sebagai variabel CSS atau konfigurasi Tailwind. **Tidak boleh ada warna atau ukuran yang ditulis langsung di komponen.** Kalau Figma tim sudah punya token, sesuaikan nilainya dengan tabel ini, terutama soal kontras.

### 4.1 Warna

Semua pasangan sudah dihitung rasio kontrasnya. WCAG 2.2 AA mensyaratkan 4,5:1 untuk teks biasa, 3:1 untuk teks besar, dan 3:1 untuk komponen antarmuka seperti garis tepi kotak isian dan cincin fokus.

| Token | Nilai | Dipakai untuk | Kontras |
| --- | --- | --- | --- |
| `--bg` | `#F6F3EC` | Latar halaman | — |
| `--surface` | `#FFFFFF` | Kartu, kotak isian, menu | — |
| `--ink` | `#1C2B22` | Teks utama | 13,4:1 di `--bg` |
| `--ink-2` | `#4E5E54` | Teks pendukung | 6,2:1 di `--bg` |
| `--ink-3` | `#5B6B61` | Teks keterangan kecil | 5,1:1 di `--bg` |
| `--primary` | `#1E6B45` | Tombol utama, tautan, angka positif | Putih di atasnya 6,5:1 |
| `--primary-dark` | `#154D32` | Hover, cincin fokus | 9,8:1 di putih |
| `--primary-soft` | `#E3F0E8` | Latar info positif | — |
| `--border` | `#E2DDD2` | Garis pemisah dekoratif | Hanya dekorasi |
| `--border-input` | `#8A8373` | Garis tepi kotak isian | 3,8:1 di putih |
| `--danger` | `#B42318` | Pesan error, angka minus | 6,6:1 di putih |
| `--accent` | `#E8A33D` | Label Sedang Merintis, sorotan | Teks `#3D2600` di atasnya 6,6:1 |

**Temuan dari prototipe:** garis kotak isian `#D8D2C4` hanya 1,5:1 terhadap putih dan **tidak lolos** syarat 3:1. Pakai `--border-input` untuk kotak isian. Warna `#D8D2C4` boleh dipakai hanya untuk garis dekoratif. Cincin fokus juga harus gelap (`--primary-dark`). Kuning terang hanya 1,3:1 terhadap putih, jadi tidak boleh dipakai sebagai cincin fokus.

### 4.2 Warna status

Satu status, satu tampilan, di semua layar dan untuk kedua peran.

| Status | Teks chip | Latar | Teks | Kontras |
| --- | --- | --- | --- | --- |
| Menunggu konfirmasi | Menunggu konfirmasi | `#FDF0D5` | `#7A4B00` | 6,6:1 |
| Belum dibayar | Belum dibayar | `#F0ECE2` | `#3D4A41` | 7,9:1 |
| Dibayar menurut toko | Dibayar menurut toko | `#E4EEFA` | `#1A3F70` | 9,0:1 |
| Lunas | Lunas | `#E3F0E8` | `#154D32` | 8,4:1 |
| Terlambat | Terlambat | `#FDECEA` | `#8A1C12` | 8,1:1 |
| Pembayaran bermasalah | Bermasalah | `#FDECEA` | `#8A1C12` + ikon peringatan | 8,1:1 |

Terlambat dan Bermasalah sama-sama merah, jadi keduanya dibedakan oleh teks dan ikon, bukan warna.

### 4.3 Tipografi

- **Font:** Plus Jakarta Sans (Google Fonts, lisensi OFL; catat di ASET.md). Satu keluarga font saja.
- **Skala (hanya ini):**

| Token | Ukuran / tinggi baris | Berat | Dipakai untuk |
| --- | --- | --- | --- |
| `--t-xs` | 12 / 16 px | 500 | Keterangan, tanggal, label chip |
| `--t-sm` | 14 / 20 px | 400–600 | Teks di kartu, label kotak isian |
| `--t-md` | 16 / 24 px | 400–600 | Teks utama, isi kotak isian, tombol |
| `--t-lg` | 20 / 28 px | 700 | Judul bagian, angka penting |
| `--t-xl` | 28 / 34 px | 700 | Judul halaman, angka utama (tagihan, laba) |

- Isi kotak isian minimal 16 px. Safari di iPhone memperbesar halaman otomatis kalau ukurannya lebih kecil.
- Angka uang dan jumlah memakai `font-variant-numeric: tabular-nums` supaya digitnya sejajar di tabel.
- Huruf kapital semua tidak dipakai. Semua judul dan label memakai huruf kapital hanya di awal kalimat.

### 4.4 Spasi, sudut, bayangan

- **Spasi:** kelipatan 4, dengan langkah utama 8 px. Nilai yang dipakai: 4, 8, 12, 16, 24, 32, 48.
- **Padding halaman:** 16 px di HP, 24–32 px di laptop.
- **Sudut membulat:** 8 px (chip kecil), 12 px (tombol dan kotak isian), 16 px (kartu).
- **Bayangan:** tidak dipakai. Pemisahan cukup dengan warna latar (`--surface` di atas `--bg`) atau garis tipis.

### 4.5 Ikon

- Satu pustaka ikon outline berlisensi terbuka (misalnya Lucide atau Tabler), dicatat di ASET.md.
- Ukuran 20 px di dalam teks dan 24 px di menu.
- Ikon di menu dan tombol selalu disertai label teks.

### 4.6 Format angka dan tanggal

- Rupiah: `Rp12.000`, tanpa desimal. Minus: `−Rp150.000`.
- Persen: bilangan bulat, `67%`.
- Tanggal di kartu: `Kam, 17 Des`. Di laporan dan riwayat: `17 Des 2026`.
- Jumlah barang selalu dengan satuan: `30 bungkus`, `20 botol`.

---

## 5. Komponen

### 5.1 Tombol

| Jenis | Tampilan | Kapan dipakai |
| --- | --- | --- |
| Utama | Latar hijau, teks putih | Satu per layar: aksi yang memajukan alur |
| Kedua | Latar putih, garis `--border-input`, teks gelap | Alternatif: Tolak, Belum diterima, Chat WhatsApp |
| Teks | Tanpa latar, teks hijau | Aksi kecil: Ganti, Lihat semua |
| Bahaya | Teks atau garis merah | Akhiri kemitraan, Hapus |

Aturan:
- Tinggi 48 px di HP, minimal 44 px di semua ukuran.
- Label berupa kata kerja yang menjelaskan hasilnya: "Simpan kunjungan", "Kirim titipan", "Uang sudah diterima". Jangan "OK", "Submit", atau "Lanjutkan" tanpa konteks.
- Tombol yang belum bisa ditekan diberi tampilan nonaktif **dan alasannya** tertulis di dekatnya, misalnya "Perbaiki harga setor yang merah dulu".
- Saat diproses, tombol menampilkan loading di dalamnya dan tidak bisa ditekan dua kali.
- Di HP, tombol utama formulir menempel di bagian bawah layar (sticky) supaya selalu terjangkau.

### 5.2 Kotak isian

- Label selalu terlihat di atas kotak. Teks bantuan opsional di bawah label.
- **Angka** (jumlah, harga) memakai `<input type="text" inputmode="numeric" pattern="[0-9]*">`. Tim GOV.UK Design System meninggalkan `type="number"` karena masalah aksesibilitas dan karena tipe itu hanya cocok untuk angka yang dinaikturunkan, sementara `inputmode="numeric"` tetap memunculkan keypad angka.
- **Jumlah barang** diberi tombol − dan + (masing-masing 48 × 48 px) di kiri dan kanan kotak, karena lebih mudah daripada mengetik dengan satu tangan.
- Rupiah diberi awalan "Rp" di dalam kotak, dan pemisah ribuan ditambahkan otomatis.
- **Validasi langsung di tempat:**
  - Periksa saat pengguna selesai mengisi kotak atau berhenti mengetik, jangan sebelum ia mulai mengetik.
  - Pesan error berada tepat di bawah kotak yang salah, berwarna merah dan diberi ikon (bukan warna saja), serta menjelaskan cara memperbaikinya.
  - Hapus pesan error begitu isiannya sudah benar.
  - Hubungkan pesan ke kotaknya dengan `aria-describedby`.

### 5.3 Kartu

- Latar putih, sudut 16 px, padding 16 px, tanpa bayangan.
- Struktur tetap: **baris atas** (nama + chip status), **isi** (1–3 baris keterangan), **baris angka** (label kiri, angka tebal kanan), lalu **aksi** (bila ada).
- Kartu yang bisa diklik seluruhnya diberi panah kanan dan efek tekan.

### 5.4 Navigasi

**HP (< 600 px):** menu bawah dengan ikon dan label, tetap terlihat saat halaman digulir. Panduan Android menyebut menu bawah cocok untuk 3–5 tujuan utama dan berubah menjadi *navigation rail* di layar besar.

| Peran | Isi menu bawah |
| --- | --- |
| UMKM | Beranda · Cari toko · Tagihan · Laporan · Riwayat |
| Toko | Beranda · Syarat titip · Laporan · Riwayat |

Produk saya dan Profil diakses dari ikon akun di kanan atas beranda, karena jarang dipakai.

**Tablet dan laptop (≥ 600 px):** menu pindah ke sidebar kiri dengan item yang sama, ditambah Produk saya dan Profil. Posisi sidebar sama di semua halaman.

**Tab** dipakai sebagai navigasi kedua di dalam satu halaman, misalnya Riwayat: Pengantaran · Penjualan · Pembayaran · Biaya.

### 5.5 Pesan singkat dan dialog

- **Pesan singkat (toast)** di bawah layar, di atas menu, selama 3–4 detik, untuk konfirmasi keberhasilan: "Titipan terkirim ke Kedai Dimas".
- **Dialog konfirmasi** hanya untuk aksi yang tidak bisa dibatalkan:
  - Uang sudah diterima (nota menjadi lunas dan final)
  - Akhiri kemitraan
  - Tolak titipan

  Judul dialog berupa pertanyaan yang jelas ("Tandai Rp288.000 sudah diterima?"), dengan dua tombol berlabel kata kerja ("Ya, sudah diterima" dan "Batal").

### 5.6 Layar kosong

Setiap layar kosong menjawab tiga hal: **apa** yang kosong, **kenapa**, dan **apa langkah berikutnya**, disertai satu tombol.

| Layar | Contoh |
| --- | --- |
| Beranda UMKM baru | "Belum ada titipan. Cari toko yang syaratnya cocok dengan produkmu." + tombol Cari toko |
| Saran produksi | "Saran muncul setelah 3 kali kunjungan. Sejauh ini: 1 dari 3." |
| Riwayat kosong | "Belum ada pembayaran. Tagihan muncul setelah kunjungan dikonfirmasi toko." |
| Hasil cari kosong | "Tidak ada toko dalam 3 km. Coba perluas jarak." + tombol Perluas ke 5 km |
| Data reputasi kurang | "Belum cukup data" (jangan tampilkan 0%) |

### 5.7 Pemuatan

| Situasi | Pola |
| --- | --- |
| Halaman atau daftar dimuat | Skeleton: kotak abu-abu berbentuk kartu, judul, dan angka |
| Tombol aksi diproses | Loading di dalam tombol |
| Proses lama dengan progres terukur (unggah foto, baca nota dengan AI) | Bilah progres + teks tahap, misalnya "Membaca nota…" |
| Filter dan tab | Ganti langsung di sisi klien tanpa indikator |

Catatan riset: menurut NN/g, skeleton membantu pengguna tahu halaman sedang dimuat sekaligus memberi gambaran bentuk halamannya, dan cocok untuk tunggu di bawah 10 detik. Penelitian lain hasilnya berbeda-beda soal apakah skeleton benar-benar terasa lebih cepat. Manfaat yang pasti adalah **tata letak tidak meloncat** saat isi muncul, jadi ukuran skeleton harus sama dengan isi aslinya.

### 5.8 Foto

- Ukuran tampilan tetap dengan `aspect-ratio`, misalnya 4:3 untuk produk dan 16:9 untuk depan toko, supaya tata letak tidak meloncat.
- Dikecilkan saat unggah: WebP, lebar maksimal 1200 px.
- Dimuat hanya saat terlihat di layar: `loading="lazy"`, kecuali foto pertama di layar.
- Selalu ada teks `alt`, misalnya "Foto depan Kedai Dimas".
- Galeri di detail toko dan produk berupa geser ke samping dengan titik penanda.

---

## 6. Pola layar

### 6.1 Beranda UMKM

Urutan dari atas ke bawah, sesuai prioritas:
1. Sapaan + nama usaha + label Sedang Merintis (bila ada)
2. **Perlu tindakan sekarang**: kunjungan yang masa titipnya habis hari ini, nota yang menunggu UMKM
3. **Saran produksi hari ini**: angka besar per produk dan rinciannya per toko
4. **Uang belum diterima**: total + jumlah nota, bisa diklik ke Tagihan
5. Kartu toko mandiri yang perlu dicatat lewat foto nota

### 6.2 Beranda toko

1. **Perlu konfirmasi sekarang**: kunjungan UMKM yang sedang berlangsung (diberi garis kuning)
2. **Titipan baru**: titipan pertama yang menunggu diterima
3. **Setoran**: tagihan jatuh tempo terdekat + tombol Sudah saya bayar
4. Titipan yang masih di rak dan tanggal habis masa titipnya

### 6.3 Formulir (form titip, kunjungan)

- Satu tugas per layar. Judul menyebut tokonya ("Kunjungan · Kedai Dimas").
- Data yang sudah diketahui sistem ditampilkan, tidak ditanyakan lagi: jumlah diantar, harga, syarat toko.
- Hasil hitung tampil langsung di bawah isian: laku, persen, tagihan.
- Tombol utama menempel di bawah layar.
- Di laptop, lebar formulir maksimal 560 px dan berada di tengah. Ringkasan hasil bisa tampil di kolom kanan.

### 6.4 Daftar dan riwayat

- Urutan terbaru di atas, dikelompokkan per tanggal.
- Filter berupa chip di atas daftar: toko, produk, bulan.
- Setiap item: tanggal, judul, angka atau status, dan 1–3 baris rincian.
- Item bisa diklik untuk membuka detail. Detail nota memuat **linimasa status** (terbit → dikonfirmasi → dibayar menurut toko → lunas) beserta siapa dan kapan, sehingga nota bisa ditelusuri sampai kunjungan dan pengantarannya.
- Pagination atau "Muat lagi" setiap 20 item.

### 6.5 Laporan

- Urutan: **angka kunci** (laba bersih, persen laku) → **temuan** ("Paling laku: Pisang Coklat di Kedai Dimas, 80%") → **tabel keuangan** → **per produk** → **per toko** → **barang di rak sekarang**.
- Perbandingan berupa batang horizontal sederhana. Tidak perlu pustaka grafik untuk ini.
- Pemilih periode di kanan atas (Minggu ini, Bulan ini, Bulan lalu).
- Setiap istilah akuntansi diberi keterangan kecil di bawahnya. Contoh: HPP, "modal barang yang laku".
- Di laptop, ringkasan dan tabel tampil dua kolom.

### 6.6 Halaman publik

- Landing: satu tombol utama **Lihat toko & produk** dan satu tombol kedua **Daftar**. "Masuk" berupa tautan di kanan atas.
- Katalog dapat dilihat tanpa login. Tombol yang butuh akun (Titip di sini, Chat WhatsApp) membuka layar masuk atau daftar, lalu kembali ke toko yang sama setelah berhasil.

---

## 7. Responsif: HP sampai laptop

| Lebar | Tata letak |
| --- | --- |
| < 600 px (HP) | Satu kolom, menu bawah, tombol utama menempel di bawah |
| 600–1023 px (tablet) | Sidebar ringkas (ikon + label kecil), konten satu kolom lebar maksimal 720 px |
| ≥ 1024 px (laptop) | Sidebar penuh, konten maksimal 1200 px di tengah, daftar–detail berdampingan, laporan dua kolom |

Aturan:
- Juri hampir pasti membuka di laptop lebih dulu. **Setiap layar inti wajib dicek di 1366 × 768 dan 390 × 844.**
- Tidak boleh ada gulir ke samping di HP. Tabel yang lebar dibungkus kotak yang bisa digulir sendiri.
- Gambar dan kartu memakai lebar fleksibel (`minmax(0, 1fr)`), bukan lebar piksel tetap.

---

## 8. Kecepatan yang terasa

### 8.1 Target

| Ukuran | Target "baik" (Google, Core Web Vitals) | Artinya |
| --- | --- | --- |
| LCP | ≤ 2,5 detik | Isi utama halaman tampil |
| INP | ≤ 200 ms | Respons setelah ditekan |
| CLS | ≤ 0,1 | Tata letak tidak meloncat |

Batas waktu respons menurut Nielsen:
- **0,1 detik** terasa seketika. Ini target untuk tombol, tab, dan hitung ulang.
- **1 detik** masih menjaga alur pikir. Ini target untuk pindah halaman.
- **10 detik** adalah batas perhatian. Proses selama ini, misalnya membaca nota dengan AI, wajib punya indikator progres.

### 8.2 Cara mencapainya

- Hitung ulang (laku, persen, tagihan) di sisi klien.
- Ambil hanya kolom yang ditampilkan dari Supabase. Batasi jumlah baris dan pakai pagination.
- Gunakan skeleton dengan ukuran sama dengan isi asli, supaya CLS tetap rendah.
- Kecilkan dan lazy-load foto (bagian 5.8).
- Untuk aksi berisiko rendah (ganti tab, filter), langsung ubah tampilan. Untuk aksi uang, tampilkan loading di tombol lalu konfirmasi setelah server berhasil.
- Ukur dengan PageSpeed Insights atau Lighthouse versi mobile, pada tautan hosting yang dinilai juri.

---

## 9. Aksesibilitas minimum (WCAG 2.2 AA)

- [ ] Kontras teks minimal 4,5:1 (teks besar 3:1). Garis kotak isian, ikon, dan cincin fokus minimal 3:1. Token di bagian 4 sudah memenuhinya.
- [ ] Target sentuh minimal 24 × 24 px (syarat WCAG 2.5.8). TitipJual memakai 44–48 px sesuai Apple HIG dan Material Design.
- [ ] Status dan error tidak dibedakan dengan warna saja; selalu ada teks atau ikon.
- [ ] Setiap kotak isian punya `<label>`. Pesan error dihubungkan lewat `aria-describedby`.
- [ ] Tombol berupa `<button>` dan tautan berupa `<a href>`, bukan `<div>` yang diberi onclick.
- [ ] Fokus keyboard terlihat jelas (cincin `--primary-dark`, 2 px).
- [ ] Gambar bermakna punya `alt`. Gambar dekoratif memakai `alt=""`.
- [ ] Ikon tanpa teks punya `aria-label`.

---

## 10. Bahasa dan penulisan

### 10.1 Daftar istilah

| Istilah sistem | Yang ditampilkan ke pengguna |
| --- | --- |
| Retur / return | Barang kembali |
| Barang rusak, dibuang | Tidak layak jual (dibuang) |
| Terjual (unit) | Laku |
| Piutang | Uang belum diterima (keterangan kecil: piutang) |
| Hutang usaha | Belum disetor ke UMKM (keterangan kecil: hutang) |
| HPP / COGS | HPP, dengan keterangan "modal barang yang laku" |
| Konsinyasi | Titip jual / titipan |
| Settlement / setoran | Setoran |
| Verifikasi KTP | Terverifikasi (centang biru) |
| Submit | Kirim / Simpan + nama bendanya |

### 10.2 Gaya

- Kalimat pendek, satu gagasan per kalimat.
- Menyapa pengguna dengan "kamu", konsisten di seluruh aplikasi.
- Tombol berupa kata kerja + benda: "Simpan kunjungan", bukan "Simpan".
- Angka selalu dengan satuan.

### 10.3 Pesan error

Rumusnya: **apa yang salah + cara memperbaikinya**, dalam bahasa sehari-hari.

| Jangan | Pakai |
| --- | --- |
| Input tidak valid | Jumlah kembali harus 0 sampai 30. |
| Error 422 | Harga setor terlalu tinggi. Maksimal Rp8.000 supaya toko mendapat 20%. |
| Gagal menyimpan | Belum tersimpan karena sinyal terputus. Coba lagi; isianmu tidak hilang. |
| Field wajib diisi | Isi nama usaha dulu. |

---

## 11. Daftar periksa sebelum submit

Cek setiap layar inti (beranda UMKM, form titip, kunjungan, foto nota, tagihan, laporan, riwayat, beranda toko) di HP 390 px **dan** laptop 1366 px.

- [ ] Hanya satu tombol utama, dan letaknya terjangkau jempol di HP
- [ ] Semua warna, ukuran huruf, dan jarak berasal dari token
- [ ] Status memakai chip dari tabel 4.2
- [ ] Ada skeleton saat memuat dan layar kosong yang memberi arah
- [ ] Error tampil di dekat kotak isian dan menjelaskan cara memperbaikinya
- [ ] Tidak ada istilah teknis tanpa penjelasan
- [ ] Tidak ada gulir ke samping di HP
- [ ] Laptop memakai sidebar, dan isi tidak melebar lebih dari 1200 px
- [ ] Foto berukuran tetap, dikompres, dan punya `alt`
- [ ] Lighthouse mobile: LCP ≤ 2,5 s, CLS ≤ 0,1
- [ ] Data demo memakai foto asli, nama yang masuk akal, dan angka yang saling cocok antarlayar

---

## 12. Cara menguji dengan cepat

Uji 15 menit per orang dengan 3 orang: Mba Mia dan dua orang yang belum pernah melihat aplikasinya.

1. Beri satu tugas tanpa petunjuk, misalnya "Titipkan 30 keripik ke Kedai Dimas" atau "Catat kunjungan hari ini, 10 bungkus kembali".
2. Minta mereka bicara sambil memakai ("aku mau pencet ini karena…").
3. Catat di mana mereka berhenti, ragu, atau salah tekan. Jangan membantu kecuali mereka benar-benar buntu.
4. Perbaiki yang paling sering membuat ragu, lalu ulangi dengan orang berikutnya.

Rekaman sesi ini (dengan izin) bisa sekaligus menjadi bahan video demo.

---

## Sumber

- Nielsen Norman Group, *10 Usability Heuristics for User Interface Design*: https://www.nngroup.com/articles/ten-usability-heuristics/
- Nielsen Norman Group, *Response Times: The 3 Important Limits* dan *Website Response Times*: https://www.nngroup.com/articles/website-response-times/
- Nielsen Norman Group, *Skeleton Screens 101*: https://www.nngroup.com/articles/skeleton-screens/
- Nielsen Norman Group, *Designing Empty States in Complex Applications*: https://www.nngroup.com/articles/empty-state-interface-design/
- Nielsen Norman Group, *Error-Message Guidelines* dan *Design Guidelines for Errors in Forms*: https://www.nngroup.com/articles/error-message-guidelines/ · https://www.nngroup.com/articles/errors-forms-design-guidelines/
- Baymard Institute, *Usability Testing of Inline Form Validation*: https://baymard.com/blog/inline-form-validation
- Jon Yablonski, *Laws of UX*: https://lawsofux.com/
- W3C, *Understanding SC 2.5.8 Target Size (Minimum)*: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum
- MDN, *Color contrast* (WCAG 1.4.3 dan 1.4.11): https://developer.mozilla.org/en-US/docs/Web/Accessibility/Understanding_WCAG/Perceivable/Color_Contrast
- Google, *Touch target size* (Material Design 48 dp): https://support.google.com/accessibility/android/answer/7101858
- Android Developers, *Layouts and navigation patterns*: https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns
- web.dev, *How the Core Web Vitals metrics thresholds were defined*: https://web.dev/articles/defining-core-web-vitals-thresholds
- GOV.UK, *Why the GOV.UK Design System team changed the input type for numbers*: https://technology.blog.gov.uk/2020/02/24/why-the-gov-uk-design-system-team-changed-the-input-type-for-numbers/
- Steven Hoober via A List Apart dan Smashing Magazine, *The Thumb Zone*: https://smashingmagazine.com/2016/09/the-thumb-zone-designing-for-mobile-users
- APJII, Survei Internet Indonesia 2025 (via Gizmologi dan detikInet): https://gizmologi.id/insight/survei-internet-indonesia-2025/
