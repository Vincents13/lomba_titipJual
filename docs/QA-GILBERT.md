# Checklist finalisasi UI Gilbert

Jalankan dari root repository. Supabase lokal dan Docker harus aktif. Jangan reset database untuk pengujian ini.

- `npm run typecheck`
- `npx supabase test db` (baseline Tahap 7: 67 tes; jumlah dapat bertambah setelah integrasi)
- `npm run build` (uji production build; membutuhkan akses font saat build)

## Pemeriksaan browser

Gunakan zoom 100%, Chrome biasa untuk UMKM, Incognito untuk Toko. Uji lebar 320, 390, 768, 1280 px. Periksa horizontal scroll, teks terpotong, navigasi, fokus Tab, tombol simpan, peta dan atribusinya. Pada mobile, pastikan tombol bawah tidak tertutup navigasi.

| Route | Skenario | Hasil yang diharapkan |
| --- | --- | --- |
| / | Simulasi 12000, 9600, 6500 | Untung 3100; bagian toko 2400 |
| /masuk | Login kedua role | Beranda sesuai role |
| /umkm dan /toko | Ringkasan awal | Data sesuai database, tanpa transaksi palsu |
| /umkm/akun/produk | Tambah, ubah, refresh | Data dan foto tetap tersedia |
| /umkm/akun/profil | Simpan tanpa pin baru | Lokasi lama tetap tersedia |
| /toko/akun/profil | Simpan tanpa foto baru | Foto lama tetap tersedia |
| /toko/akun | Ubah kategori, tutup/buka penerimaan | Data tersimpan, pencarian UMKM mengikuti status |
| /umkm/cari | Pilih produk tahan 1 / 60 hari | Radius awal 3 / 10 km |
| /umkm/cari | Daftar/peta, filter, detail | Hasil sesuai data dan radius |
| /toko/cari | Filter kategori/merintis | Tidak ada modal atau koordinat privat UMKM |
| /umkm/akun | Label merintis | Sesuai kelayakan, bukan data contoh |

## Sebelum integrasi

- Ganti foto uji diagram/logo dengan foto produk dan toko yang diizinkan tim.
- Pastikan .env.local tidak masuk Git.
- Catat route dan RPC kemitraan, titipan, nota, pembayaran, notifikasi dari Vincent/Matthew sebelum mengaktifkan tombol terkait.
- Verifikasi transaksi lengkap setelah integrasi: pengajuan, kontrak, pengantaran, hitung sisa, konfirmasi nota, pembayaran, reputasi dan dashboard.
- Jangan menghapus route preview lokal sebelum tim sepakat tidak memerlukannya.

Checklist ini merupakan rencana pengujian, bukan laporan hasil tes.
