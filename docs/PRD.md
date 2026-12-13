# PRD TitipJual

Dasar produk adalah dokumen tim *TitipJual Dijelaskan* (revisi terakhir berisi bagian "Aturan main untuk kasus yang rumit") serta keputusan pemilik pada 2 dan 3 Desember 2026. PRD ini menjadi acuan bersama di repo. Prototipe visual menyusul.

## Tujuan dan pengguna

UMKM makanan dan minuman olahan perlu menemukan toko sekitar yang menerima titipan dan mengetahui berapa barang yang laku, berapa yang kembali, dan berapa rupiah yang harus disetor toko. Toko membutuhkan aturan titipan yang jelas dan kesempatan memeriksa hitungan sebelum membayar. Keberhasilan alur utama terlihat ketika kedua pihak bisa menelusuri satu nota lunas sampai ke pengantaran asalnya.

| Pengguna | Yang dapat dilakukan |
| --- | --- |
| Pemilik UMKM | Mengelola produk dan modal, mencari toko, menyepakati kontrak, mengantar barang, menghitung sisa, memantau setoran, dan menandai uang sudah diterima. |
| Pemilik toko terdaftar | Menawarkan ruang rak, mencari produk dan mengajak UMKM menitip, menanggapi pengajuan, menyepakati kontrak, memeriksa hitungan, dan menandai sudah membayar. |
| Pemilik toko mandiri | Membuka nota tertentu dari tautan WhatsApp, memeriksa hitungan, mengonfirmasi atau melaporkan selisih, dan menandai sudah membayar. Catatan toko langganan dan kesepakatannya dikelola privat oleh UMKM pembuatnya. |

UMKM mengantar sendiri. Uang berpindah langsung antara toko dan UMKM melalui transfer atau tunai. Ruang lingkup layanan berakhir pada pencatatan dan bukti setoran.

## Cakupan lomba

Pengelompokan mengikuti 24 fitur inti dan 6 pelengkap dalam dokumen tim. Utamakan perjalanan satu pasangan UMKM–toko sampai lunas, lalu lengkapi fitur inti lainnya.

| Area | Fitur inti |
| --- | --- |
| Publik (3) | Landing dengan simulasi harga setor. Daftar, masuk, dan profil awal sesuai peran. Halaman nota melalui tautan untuk konfirmasi, melaporkan selisih, dan menandai sudah membayar, disertai tawaran klaim profil. |
| UMKM (9) | Beranda dengan agenda kunjungan dan peringatan. Produk lengkap dengan foto, harga jual, harga setor standar, modal, masa simpan, informasi PIRT/halal. Cari toko melalui daftar dan peta. Detail toko. Kemitraan dengan chat dan kontrak berversi. Catatan toko mandiri beserta kesepakatannya. Surat titip dengan harga terkunci. Hitung sisa (sisa, retur, ditarik). Setoran dan nota yang bisa dibagikan, termasuk tombol **Uang sudah diterima**. |
| Toko (7) | Beranda. Profil toko dengan saklar menerima titipan, kategori, kapasitas, jam buka, pengunjung, jadwal setor, aturan retur, pin, dan foto depan. Pengajuan masuk dengan opsi terima, tolak, atau usul perubahan. Cari produk UMKM dengan bagian Sedang Merintis dan tombol **Ajak titip**. Titipan di rak per UMKM dan kedaluwarsa. Konfirmasi hitungan. Tombol **Sudah saya bayar** dengan bukti transfer opsional. |
| Lintas peran (5) | Notifikasi ajakan titip, pengajuan, persetujuan kontrak, hitungan, jatuh tempo, dan kedaluwarsa. Pengingat dan lunas otomatis. Reputasi. Label Sedang Merintis. Demo berganti peran. |

Pelengkap meliputi profil publik, perbandingan hingga tiga toko, cetak/PDF nota, daftar mitra UMKM, verifikasi lokasi dari kunjungan berulang, dan panel admin. Antarmuka ditujukan untuk HP dan laptop. Form kunjungan harus nyaman diisi satu tangan.

## Aturan dan skenario penerimaan

### Akun dan profil awal

Alur mengikuti prototipe Figma: daftar → pilih peran → profil awal → selamat datang. **Keputusan pemilik (8 Des 2026):** peran dipilih satu kali saja. Pilihan diletakkan di titik pertama isian mulai berbeda per peran. Isian daftar sama untuk kedua peran, jadi peran dipilih sesudah daftar, tepat sebelum form profil yang berbeda. Landing hanya punya satu tombol **Daftar**, tanpa "Daftar sebagai UMKM/Toko".

- **Daftar:** nama, nomor WhatsApp, email, dan kata sandi (minimal 8 karakter, berisi huruf dan angka). Nomor WA disimpan dalam format 62… untuk tautan nota.
- **Masuk** memakai email dan kata sandi. Email juga dipakai untuk tautan konfirmasi dan lupa sandi. **Keputusan pemilik (8 Des 2026):** tidak ada masuk dengan nomor HP, dan halaman masuk tidak memakai tombol Coba demo.
- **Peran** melekat pada akun. **Keputusan pemilik (8 Des 2026):** peran tidak bisa diganti, berbeda dari teks "bisa diubah nanti" di prototipe.
- **Profil awal UMKM** (2 langkah): nama usaha, lama usaha (< 1 tahun, 1–2 tahun, > 2 tahun), rentang omzet (< Rp5 juta, Rp5–25 juta, > Rp25 juta), kelurahan, kota, dan pin lokasi opsional. Langkah 2 adalah produk pertama: foto, nama, kategori, harga jual, harga setor, modal, masa simpan, PIRT, halal. Produk pertama boleh dilewati. Untuk syarat label, "usia usaha ≤ 2 tahun" berarti pilihan < 1 tahun atau 1–2 tahun, dan "omzet ≤ Rp25 juta" berarti pilihan < Rp5 juta atau Rp5–25 juta.
- **Profil awal toko** (1 langkah): nama, jenis, kategori yang diterima, komisi (%), jadwal setor, kapasitas rak, alamat, keterangan lokasi opsional (maks. 120 karakter, misalnya "di dalam kampus ISTTS, sebelah kantin"), kelurahan, kota, pin lokasi (wajib), dan foto tampak depan. Keterangan lokasi tampil di hasil cari, detail toko, dan profil publik. Komisi hanya informasi bagi UMKM saat memilih toko. Harga setor yang mengikat tetap berasal dari kontrak.
- **Profil menerima titipan** (halaman profil toko): saklar **sedang menerima titipan**, kategori yang diterima, kapasitas rak, komisi, jadwal setor, jam buka, tipe pengunjung, aturan retur, dan deskripsi. Saklar yang dimatikan hanya menutup pengajuan baru; kemitraan yang berjalan tetap aktif. Aturan retur toko mengisi awal aturan retur di setiap pengajuan baru. Tafsiran teknis: tipe pengunjung dipilih dari daftar tetap (pelajar, mahasiswa, pekerja kantor, keluarga, wisatawan, warga sekitar) agar bisa dipakai filter Cari toko.
- Pengguna yang belum mengisi profil awal selalu diarahkan ke onboarding saat membuka halaman UMKM atau toko.
- **Keamanan login:** kata sandi disimpan sebagai hash oleh Supabase Auth. Sesi memakai JWT yang berlaku 1 jam dan disegarkan otomatis. Ada fitur lupa kata sandi lewat email. Setelah kata sandi diganti, sesi di perangkat lain dikeluarkan.

### Temukan dan sepakati

- Cari toko berdasarkan lokasi dan masa simpan produk. Saran awal untuk ≤2 hari adalah 3 km, 3–14 hari 5 km, 15–60 hari 10 km, dan >60 hari 15 km. Pengguna dapat mengganti radius, menyaring jenis toko, jadwal setor dan pengunjung, serta mengurutkan jarak atau reputasi. Alamat rumah UMKM yang tampil ke pengguna lain dibatasi sampai kelurahan.
- Chat melekat pada satu pengajuan. Tafsiran teknis: pesan bisa dikirim selama kemitraan diajukan atau aktif; toko mandiri tidak punya chat karena tidak punya akun. Penerima mendapat satu notifikasi **Pesan baru** dan tidak mendapat notifikasi tambahan sampai notifikasi itu dibaca; pesan yang ikut dikirim bersama pengajuan cukup diwakili notifikasi **Pengajuan titip baru**. Kontrak memuat harga jual dan harga setor **per produk**, jatuh tempo, dan aturan retur. Untuk toko terdaftar, kedua pihak harus menyetujui versi kesepakatan yang sama sebelum pengantaran.
- **Keputusan pemilik:** kontrak tidak pernah diedit langsung. Setiap perubahan menjadi versi baru.
- **Keputusan pemilik:** untuk toko mandiri, UMKM mengisi sendiri kesepakatan catatan berisi harga jual, harga setor per produk, dan jatuh tempo. Kesepakatan ini berversi seperti kontrak tetapi tidak memerlukan persetujuan toko. Toko mandiri melihat harga pada nota melalui tautan.
  - Tafsiran teknis: kemitraan dengan toko mandiri langsung aktif saat dicatat, dan setiap perubahan kesepakatan langsung menjadi versi baru yang berlaku. Barang yang sudah di rak tetap memakai harga pengantarannya. Data toko mandiri berisi nama, nama pemilik, nomor WhatsApp untuk tautan nota, alamat, pin opsional, dan catatan; semuanya hanya terlihat oleh UMKM pembuatnya. Mengakhiri toko mandiri memakai syarat yang sama dengan toko terdaftar (rak kosong dan semua nota lunas).
- **Keputusan pemilik (8 Des 2026), alur kontrak:**
  - UMKM mengajukan kontrak versi 1 ke toko terdaftar. Toko yang mematikan saklar **menerima titipan** tidak bisa diajukan. Produk yang kategorinya tidak termasuk kategori yang diterima toko tetap boleh diajukan, dengan peringatan bagi kedua pihak.
  - **Keputusan pemilik (ajakan titip):** toko terdaftar boleh menekan **Ajak titip** pada produk di Cari produk, dengan pesan opsional (maks. 300 karakter). Ajakan hanya undangan: UMKM mendapat notifikasi yang membuka form pengajuan dengan toko dan produk sudah terisi, lalu UMKM tetap mengisi dan mengirim kontrak versi 1 seperti biasa. Pengajuan itu menandai ajakan **diterima**; UMKM juga boleh menolak, dan toko mendapat notifikasi. Batas anti-spam: satu ajakan menunggu per pasangan toko–UMKM, ajakan kedaluwarsa setelah 14 hari, dan setelah ditolak toko baru boleh mengajak UMKM yang sama lagi 7 hari kemudian. Toko harus sedang menerima titipan dan belum punya pengajuan atau kemitraan berjalan dengan UMKM itu.
  - Contoh: Kedai Dimas mengajak Dapur Bu Sri untuk Keripik Tempe dengan pesan "Rak camilan kami masih kosong." Bu Sri membuka notifikasi, mengisi harga setor Rp9.600, dan mengirim pengajuan. Kedai Dimas lalu menyetujui seperti pengajuan biasa.
  - UMKM maupun toko boleh mengusulkan versi baru, baik saat pengajuan maupun saat kemitraan aktif. Pengusul otomatis dianggap setuju, pihak lain menekan **Setujui** atau **Tolak**. Hanya usulan terbaru yang bisa dijawab; usulan yang lebih baru menggantikan usulan yang masih menunggu.
  - Selama usulan menunggu, versi yang sudah berlaku tetap dipakai untuk pengantaran. Contoh: kontrak v1 setor Rp9.600 aktif, Bu Sri mengusulkan v2 setor Rp10.000. Pengantaran sebelum Dimas menyetujui tetap terkunci Rp9.600.
  - Penolakan toko atas pengajuan membuat kemitraan **Ditolak**. Saat kemitraan aktif, penolakan hanya menolak versi itu. UMKM dapat membatalkan pengajuan yang belum disetujui; penolakan UMKM atas usulan balasan toko sebelum pernah aktif juga membatalkan pengajuan. Keduanya tampil sebagai **Dibatalkan**.
  - Kemitraan aktif boleh diakhiri salah satu pihak hanya bila sisa di rak 0 dan semua nota lunas. Riwayat kontrak, pengantaran, dan nota tetap tersimpan, dan UMKM boleh mengajukan lagi ke toko yang sama.
- Jatuh tempo diatur di kontrak dengan salah satu pilihan: **bayar saat kunjungan**, **H+X hari** setelah nota terbit, atau **tanggal tetap**.
  - **Keputusan pemilik (10 Des):** jatuh tempo dihitung dari tanggal nota terbit (tanggal WIB hitung sisa) dan tidak bergeser saat nota direvisi. Hasilnya tidak boleh lebih awal dari tanggal nota dikonfirmasi; bila lebih awal, jatuh tempo menjadi tanggal konfirmasi. Contoh H+7: nota terbit 10 Des dan dikonfirmasi 11 Des jatuh tempo 17 Des; nota terbit 10 Des yang baru dikonfirmasi 20 Des jatuh tempo 20 Des. Bayar saat kunjungan jatuh tempo pada tanggal terbit, dengan batas yang sama. Tanggal tetap memakai kemunculan pertama tanggal itu pada atau setelah tanggal terbit.
- Harga jual Rp12.000, harga setor Rp9.600, dan modal Rp6.500 menghasilkan bagian toko Rp2.400 serta untung UMKM Rp3.100 per bungkus laku. Persentase bagian toko dapat ditampilkan sebagai informasi turunan.

### Antar dan hitung

- **Keputusan pemilik:** stok dicatat per pengantaran. Setiap item surat titip mengunci harga jual dan harga setor dari versi kontrak yang berlaku saat diantar. Untuk produk dan toko yang sama, pengguna tetap dapat mengenali tiap pengantaran beserta jumlah awal, kedaluwarsa, harga, dan sisanya. Surat titip serta kunjungan hitung sisa merekam waktu dan lokasi.
- **Keputusan pemilik:** satu kali hitung sisa menerbitkan **satu nota** yang mencakup semua barang di toko itu sejak hitung sisa terakhir. Saat berkunjung, UMKM menghitung sisa dulu, lalu mengisi ulang rak. Pengantaran isi ulang masuk ke periode berikutnya.
- Per produk: **terjual = sisa awal + total diantar − sisa akhir − retur − ditarik**. Sisa awal adalah sisa akhir dari hitungan sebelumnya yang sudah dikonfirmasi, dan bernilai 0 pada hitungan pertama. Sisa akhir menjadi sisa awal periode berikutnya. Semua jumlah bilangan bulat ≥0 dan sisa akhir + retur + ditarik maksimal sebesar sisa awal + total diantar.
- **Retur** adalah barang rusak atau kedaluwarsa dan menjadi rugi modal UMKM. **Ditarik** adalah barang dalam kondisi baik yang dibawa pulang UMKM. Keduanya tidak ditagih.
- **Keputusan pemilik, pembagian ke pengantaran:** toko cukup mengonfirmasi total sisa, retur, dan ditarik per produk. Sistem membaginya otomatis. Sisa akhir dianggap berasal dari pengantaran terbaru. Barang yang keluar dari rak diambil dari pengantaran tertua dengan urutan retur, lalu ditarik, lalu laku. Tagihan tiap baris dihitung dari harga yang terkunci pada pengantaran tersebut.
- Contoh Bu Sri: 30 bungkus, sisa 8, retur 2 menghasilkan 20 terjual, nota Rp192.000, margin barang terjual Rp62.000, dan rugi modal retur Rp13.000. Setelah hitung sisa, Bu Sri mengisi ulang 10 bungkus. Pada kunjungan berikutnya sisa awal 8 + diantar 10, sisa akhir 5, tanpa retur dan ditarik, sehingga terjual 13 dan nota Rp124.800.
- Contoh perubahan harga: 1 Des 30 bungkus (kontrak v1, setor Rp9.600) dan 8 Des 20 bungkus (kontrak v2, setor Rp10.000). Hitung sisa: sisa 12, retur 3, ditarik 0. Sisa 12 dari pengantaran 8 Des. Dari pengantaran 1 Des: retur 3, laku 27 = Rp259.200. Dari pengantaran 8 Des: laku 8 = Rp80.000. Total 35 terjual, nota Rp339.200.
- Contoh ditarik: pengantaran yang sama, sisa 10, retur 0, ditarik 5. Sisa 10 dari pengantaran 8 Des. Dari pengantaran 1 Des: ditarik 5, laku 25 = Rp240.000. Dari pengantaran 8 Des: laku 10 = Rp100.000. Total 35 terjual, nota Rp340.000.
- Nilai rupiah disimpan bulat. Nota menyimpan harga yang digunakan per baris sehingga perubahan harga sesudahnya tidak mengubah nota lama.
- **Keputusan pemilik (10 Des), nomor nota:** nomor nota memakai satu urutan global untuk seluruh aplikasi: NT-0001, NT-0002, dan seterusnya. Nomor diberikan saat nota terbit dan tetap sama walau nota direvisi.
- **Keputusan pemilik (10 Des), hitung sisa berurutan:** hitung sisa baru ditolak selama nota sebelumnya pada kemitraan yang sama masih menunggu konfirmasi atau disanggah. UMKM menyelesaikan revisi dan konfirmasi nota itu lebih dulu. Mengantar barang (surat titip) tetap boleh.
- **Keputusan pemilik (10 Des), sisa di rak:** sisa tiap item pengantaran diperbarui saat nota dikonfirmasi, bukan saat nota terbit atau direvisi. Sebelum itu beranda, peringatan kedaluwarsa, dan syarat mengakhiri kemitraan memakai sisa terakhir yang sudah dikonfirmasi. Dengan begitu pengurangan stok dari versi nota yang direvisi tidak terhitung dua kali.
- **Keputusan pemilik (11 Des), produk nonaktif:** produk yang dinonaktifkan UMKM tidak bisa dimasukkan ke surat titip baru, walau masih tercantum di kontrak yang berlaku. UMKM perlu mengaktifkannya lagi di Produk saya untuk mengantarnya. Barang dari produk itu yang sudah ada di rak tetap dihitung seperti biasa saat hitung sisa.
- **Keputusan pemilik (11 Des), isian hitung sisa lengkap:** saat hitung sisa, UMKM wajib mengisi sisa akhir, retur, dan ditarik untuk semua produk yang masih punya barang di rak toko itu. Produk yang tidak punya barang di rak toko itu tidak boleh diisi.
- **Keputusan pemilik (11 Des), nota Rp0:** nota tetap terbit walau tidak ada barang yang laku (total Rp0). Kunjungan, retur, dan barang ditarik tetap tercatat. Akibatnya saat nota dikonfirmasi diatur bersama alur konfirmasi.

### Lokasi kunjungan

- **Keputusan pemilik:** surat titip dan hitung sisa tetap tersimpan walau GPS gagal atau izin lokasi ditolak. Lokasi hanya bukti pendukung. Nota sah karena dikonfirmasi toko.
- **Keputusan pemilik, mengikuti dokumen tim:** setiap kunjungan diberi status lokasi **Sesuai lokasi** jika jarak ke pin toko ≤200 m dengan akurasi GPS ≤100 m, **Di luar area** jika lebih dari 200 m dari pin toko, dan **Lokasi tidak tersedia** jika GPS gagal atau izin ditolak. Batas 200 m dapat diubah melalui pengaturan.
- Tafsiran teknis untuk kasus yang tidak tertulis di dokumen tim: posisi dengan akurasi lebih buruk dari 100 m diberi status Lokasi tidak tersedia agar kunjungan tidak salah ditandai Di luar area. Toko mandiri yang belum punya pin tetap menyimpan posisi kunjungan tanpa status.
- **Keputusan pemilik (12 Des), verifikasi lokasi toko:** toko terdaftar mendapat lencana **Lokasi terverifikasi** bila sejak pin toko terakhir diubah ada minimal 3 kunjungan berstatus Sesuai lokasi (surat titip atau hitung sisa, dari UMKM mana pun) yang terjadi di minimal 2 tanggal WIB berbeda. Kunjungan Di luar area dan Lokasi tidak tersedia tidak dihitung. Mengubah pin mencabut verifikasi, dan hitungan mulai lagi dari kunjungan sesudah pin baru. Toko mandiri tidak diverifikasi. Angka 3 dan 2 dapat diubah melalui pengaturan.

### Konfirmasi dan lunasi

- Status nota: **menunggu konfirmasi**, **belum dibayar**, **dibayar menurut toko**, **lunas**, **terlambat**, dan **pembayaran bermasalah**.
- **Keputusan pemilik (11 Des), nota Rp0 dikonfirmasi:** nota Rp0 yang dikonfirmasi toko langsung berstatus lunas karena tidak ada uang yang perlu dibayar. Tanggal lunasnya adalah waktu konfirmasi.
- Hitung sisa menerbitkan nota berstatus menunggu konfirmasi. Toko dapat mengonfirmasi menjadi belum dibayar, atau memilih **Ada yang tidak sesuai** dan mengisi alasan.
- **Keputusan pemilik:** jika ada selisih, UMKM merevisi hitungan dan toko mengonfirmasi ulang. Nomor nota tetap sama. Alasan, hitungan sebelum/sesudah, waktu, dan pelaku revisi dapat ditelusuri. Tagihan dan pengurangan stok untuk versi lama tidak boleh terhitung dua kali.
- **Keputusan pemilik:** status lunas ditentukan oleh penerima uang, yaitu UMKM. Toko menekan **Sudah saya bayar** (transfer atau tunai, bukti opsional) sehingga nota menjadi dibayar menurut toko. UMKM lalu menekan **Uang sudah diterima** sehingga nota menjadi lunas, atau **Belum diterima** sehingga nota menjadi pembayaran bermasalah yang diselesaikan lewat chat.
- **Keputusan pemilik:** UMKM boleh langsung menekan **Uang sudah diterima** dari status belum dibayar, terlambat, atau pembayaran bermasalah, misalnya saat toko membayar tunai ketika kunjungan. Dalam kasus itu, tanggal bayar adalah tanggal UMKM menandai.
- **Keputusan pemilik (11 Des), pembayaran:** pembayaran selalu penuh sebesar total tagihan nota; tidak ada bayar sebagian. Alasan saat UMKM menekan **Belum diterima** boleh dikosongkan (paling panjang 500 huruf).
- **Keputusan pemilik:** jika UMKM tidak merespons 7 hari setelah toko menandai bayar, nota otomatis lunas. Job harian mengirim pengingat kepada UMKM pada hari ke-3 dan ke-6. Sebelum hari ke-7, UMKM masih dapat menekan Belum diterima. Nota yang sudah lunas, baik manual maupun otomatis, bersifat final. Batas 7 hari dapat diubah melalui pengaturan.
- Nota terkonfirmasi yang melewati jatuh tempo dan belum ditandai bayar tampil terlambat.
- **Keputusan pemilik (11 Des), nota bermasalah lewat jatuh tempo:** nota berstatus pembayaran bermasalah tidak tampil terlambat dan tidak memicu notifikasi Setoran terlambat, karena kedua pihak sudah diberi tahu saat nota menjadi bermasalah dan penyelesaiannya lewat chat. Job harian tidak diubah.
- **Keputusan pemilik (9 Des):** sehari sebelum jatuh tempo, toko menerima pengingat setoran. Sehari setelah jatuh tempo, bila nota masih belum ditandai bayar, toko dan UMKM menerima notifikasi **Setoran terlambat**. Masing-masing dikirim sekali per nota. Toko mandiri tidak menerima notifikasi karena tidak punya akun.
- **Keputusan pemilik (9 Des):** dua hari sebelum tanggal kedaluwarsa, UMKM dan toko menerima peringatan untuk barang yang masih di rak, misalnya "8 Keripik Tempe kedaluwarsa 20 Des". Satu notifikasi per pengantaran dan dikirim sekali. Batas 1 dan 2 hari disimpan sebagai pengaturan.
- Tafsiran teknis lunas otomatis: hari dihitung menurut tanggal WIB sejak pembayaran terakhir yang masih menunggu. Bila UMKM menekan Belum diterima lalu toko menandai bayar lagi, hitungan mulai dari awal. Bila job sempat terlewat beberapa hari, hanya pengingat terbaru yang dikirim.
- Toko mandiri dapat memeriksa, menyetujui, menyanggah, dan menandai sudah membayar untuk satu nota lewat tautan tanpa login. Alur lunasnya sama dengan toko terdaftar. Membuka pratinjau tautan saja tidak mengubah status. Transaksi melalui tautan dikecualikan dari reputasi publik.
- **Keputusan pemilik (12 Des):** aksi lewat tautan tanpa login (konfirmasi, sanggah, tandai sudah bayar) hanya untuk nota toko mandiri. Nota toko terdaftar yang dibuka lewat tautan hanya bisa dilihat; untuk menanggapi, toko masuk ke akunnya. Ini mencegah UMKM yang memegang tautan mengonfirmasi notanya sendiri.
- **Keputusan pemilik (12 Des):** klaim profil hanya mencatat bahwa toko mandiri itu kini punya akun toko dan memberi tahu UMKM. Kemitraan dan nota lama tetap tercatat sebagai toko mandiri dan tidak dipindah ke akun toko.
- **Keputusan pemilik (12 Des):** menandai sudah bayar lewat tautan tidak memakai bukti; toko mandiri hanya memilih cara bayar dan boleh menulis catatan.
  - Tafsiran teknis: satu tautan aktif per nota (membuat tautan baru mencabut yang lama), berlaku 30 hari dari pengaturan atau sampai nota lunas, dan berhenti berlaku setelah 10 aksi gagal. Semua alasan tautan tidak berlaku memakai pesan yang sama: "Tautan tidak berlaku. Minta tautan baru ke UMKM."

### Nilai dan demo

- Reputasi toko menunjukkan ketepatan waktu setor. Reputasi UMKM menunjukkan tingkat laku. Hanya transaksi yang dikonfirmasi kedua pihak lewat akun yang memenuhi syarat.
- **Keputusan pemilik:** reputasi dihitung dari **90 hari terakhir**. Jika kurang dari 5 nota yang memenuhi syarat, tampilkan **Belum ada rating**, bukan angka 0.
- **Setor tepat waktu** memakai tanggal toko menandai bayar, sehingga toko tidak dirugikan jika UMKM lambat mengonfirmasi. Nota yang sedang dalam status pembayaran bermasalah tidak dihitung.
- Label **Sedang Merintis** diberikan jika minimal dua syarat terpenuhi: usia usaha ≤2 tahun, omzet bulanan ≤Rp25 juta, dan jumlah toko aktif <5. **Toko aktif** adalah toko terdaftar atau toko mandiri dengan pengantaran atau nota dalam 30 hari terakhir. Label berakhir ketika syarat yang terpenuhi kurang dari dua atau setelah 90 hari sejak pertama diberikan. **Keputusan pemilik:** label hanya bisa didapat sekali per akun.
- Angka batas label, batas lunas otomatis 7 hari, dan radius GPS 200 m disimpan sebagai pengaturan yang dapat diubah admin tanpa mengubah kode (halaman `/admin/pengaturan`).
- Juri dapat berganti peran UMKM/toko dan mengikuti transaksi contoh yang sama. Reset terjadwal hanya mencakup data demo. Gunakan data contoh yang jelas ditandai.
- Tafsiran teknis mode demo (9 Des): juri masuk lewat halaman masuk biasa dengan akun demo yang dicantumkan di berkas pengumpulan (tanpa tombol Coba demo). Akun demo UMKM **Dapur Bu Sri** dan toko **Kedai Dimas** dipasangkan. Di bawah kepala aplikasi tampil bilah **Mode demo** dengan tombol **Lihat sebagai Toko/UMKM** yang memindahkan sesi ke akun pasangan tanpa kata sandi. Tombol ini hanya ada pada akun bertanda demo. Email dan kata sandi akun demo tidak dapat diubah dari aplikasi agar juri lain tidak terkunci.

### Panel admin (pelengkap)

- **Keputusan pemilik (9 Des):**
  - **Verifikasi akun:** admin memeriksa nomor WhatsApp, alamat, dan **foto KTP**. Hasilnya hanya lencana **Terverifikasi** di profil, hasil cari toko, katalog produk, dan detail kemitraan. Akun yang belum diverifikasi tetap bisa memakai semua fitur.
  - **Foto KTP:** disimpan di penyimpanan privat yang hanya bisa dibuka pemilik dan admin, lalu **dihapus begitu admin menyetujui atau menolak**. NIK tidak dicatat ulang. Yang tersisa hanya status, tanggal, admin pemeriksa, dan alasan penolakan.
  - **Laporan:** pengguna yang masuk (UMKM atau toko) dapat menekan **Laporkan** di detail toko, detail kemitraan, dan profil publik UMKM/toko (bukan profil sendiri). Di Cari produk, toko punya tautan **Laporkan** per UMKM yang membuka profil publik dengan formulir laporan terbuka, jadi toko bisa melaporkan UMKM yang belum bermitra. Alasannya alamat salah, tutup permanen, data palsu, tidak menepati kesepakatan, atau lainnya (wajib catatan). Terlapor tidak melihat laporan maupun pelapornya. Admin menandai **Ditindaklanjuti** atau **Diabaikan**, dan pelapor mendapat notifikasi.
  - **Tidak ada akun admin demo.** Admin dibuat lewat SQL; panel admin ditunjukkan di video demo.
- Tafsiran teknis (9 Des):
  - Satu permintaan verifikasi menunggu per akun, dan satu laporan terbuka per pasangan pelapor–terlapor. Penolakan verifikasi wajib beralasan, lalu pengguna boleh mengajukan lagi. Admin bisa mencabut lencana dengan alasan.
  - Contoh: Bu Sri mengunggah KTP. Admin menelepon nomor WA-nya dan mencocokkan nama KTP dengan nama akun, lalu menekan Setujui. Lencana muncul, foto KTP terhapus, dan Bu Sri mendapat notifikasi.
  - Pengaturan diubah lewat form dengan batas wajar per angka. Contoh: lunas otomatis harus lebih besar dari hari pengingat terakhir, jadi bila pengingat hari ke-3 dan ke-6, lunas otomatis minimal 7 hari. Setiap perubahan admin tercatat di log.

## Keputusan yang masih terbuka

| Sebelum mengerjakan | Konfirmasi yang dibutuhkan |
| --- | --- |
| Rumus reputasi | Penyebut tingkat laku. Usulan: terjual ÷ (terjual + retur + ditarik), sedangkan barang yang masih di rak tidak dihitung. Apakah nota yang lewat jatuh tempo dan belum dibayar sama sekali ikut dihitung sebagai tidak tepat waktu? Usulan: ya, agar toko yang tidak membayar tidak terlihat baik. |
| Jatuh tempo tanggal tetap | **Sudah diputuskan (10 Des): usulan dipakai.** Kontrak memilih tanggal 1–28, dan jatuh tempo adalah kemunculan pertama tanggal itu pada atau setelah nota terbit. Contoh untuk tanggal 25: nota 10 Des jatuh tempo 25 Des, nota 27 Des jatuh tempo 25 Jan. Lihat juga keputusan jatuh tempo 10 Des di bagian Temukan dan sepakati. |
| Desain | Prototipe Figma diterima 8 Desember 2026 dan menjadi acuan tampilan (token warna, tipografi, frame onboarding). | 
| Nota Rp0 dan reputasi UMKM (11 Des, untuk Gilbert) | Sejak P4a, nota Rp0 yang dikonfirmasi langsung lunas, sehingga ikut dihitung dalam syarat minimal 5 nota reputasi UMKM walau tidak ada barang keluar dari rak. Usulan: hanya hitung nota dengan laku + retur + ditarik > 0. Reputasi toko tidak terpengaruh karena nota Rp0 tidak punya pembayaran. Belum diputuskan; migrasi reputasi milik Gilbert dan tidak diubah. |

## Ketentuan lomba

Sumber: Rulebook Web Application Techcomfest 2027 (babak penyisihan).

- **Tema (C):** Sub-Tema 2, Economy & Digital Empowerment (SDG 8). Fokusnya digitalisasi UMKM untuk memperluas akses pasar, meningkatkan efisiensi operasional, dan mendorong pertumbuhan ekonomi lokal yang inklusif.
- **Karya (G):**
  - Karya orisinal yang belum pernah dipublikasikan atau dilombakan.
  - Framework apa pun boleh dipakai. Website builder seperti Wix dan WordPress dilarang.
  - Ikon, logo, font, dan aset lain disediakan peserta. **Keputusan pemilik (3 Desember 2026):** aset pihak luar berlisensi terbuka boleh dipakai, misalnya font, pustaka ikon, dan peta OpenStreetMap. Setiap aset dicatat sumber dan lisensinya di [ASET.md](ASET.md). Template tampilan atau dashboard siap pakai tetap tidak digunakan.
  - Dilarang memakai template serta memuat SARA, pornografi, unsur promosi, atau pelanggaran hukum.
  - AI boleh dipakai bila tim bertanggung jawab atas keamanan data pengguna dan mampu menjelaskan serta mempertanggungjawabkan kodenya saat verifikasi.
- **Pengumpulan (G.7, I.2):**
  - Video demo di Google Drive dengan akses viewer.
  - Tautan web yang di-hosting dan dapat diakses publik.
  - Repo GitHub dalam bentuk monorepo.
  - Batas waktu **18 Desember 2026 pukul 23.59 WIB**. Karya yang terlambat tidak dinilai.
- **Penilaian penyisihan (H):**

  | Kriteria | Bobot | Penilaian |
  | --- | --- | --- |
  | Kesesuaian tema dan solusi | 25% | Relevansi dengan sub-tema, kejelasan masalah, dan dampak solusi |
  | Fungsionalitas dan kinerja | 30% | Lancar diakses lewat tautan hosting, fitur utama tanpa bug fatal, cepat dimuat, dan responsif |
  | Desain UI/UX | 25% | Kemudahan navigasi, kenyamanan, serta konsistensi tata letak, warna, dan tipografi |
  | Video demo | 20% | Alur jelas, runtut, informatif, dan konsep mudah dipahami |
- **Jadwal setelah pengumpulan:** pengumuman 10 finalis pada 6 Januari 2027 dan konfirmasi finalis 2–9 Januari 2027. Final luring pada 27 Januari 2027 di Politeknik Negeri Semarang, dan peserta wajib dapat menunjukkan kode sumber bila juri meminta.
