import type { Metadata } from "next";
import { KerangkaPublik } from "@/components/alur/jelajah";
import { DokumenHukum } from "@/components/bantuan/dokumen-hukum";
import { ambilPengguna } from "@/server/auth/sesi";

export const metadata: Metadata = { title: "Kebijakan Privasi · TitipJual" };

// Isi mengikuti data yang benar-benar disimpan aplikasi (lihat docs/ARSITEKTUR.md). Bila fitur
// menyimpan data baru, perbarui halaman ini dalam perubahan yang sama.
export default async function KebijakanPrivasi() {
  const pengguna = await ambilPengguna();
  return (
    <KerangkaPublik pengguna={pengguna}>
      <DokumenHukum
        judul="Kebijakan Privasi"
        berlaku="16 Desember 2026"
        ringkas="TitipJual mencatat titip jual antara UMKM dan toko. Halaman ini menjelaskan data apa yang kami simpan, untuk apa, siapa yang bisa melihatnya, dan bagaimana kamu mengaturnya, sesuai Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi."
        pasangan={{ href: "/syarat", nama: "Syarat Layanan" }}
        isi={[
          ["data", "Data yang kami simpan"], ["guna", "Untuk apa data dipakai"], ["lihat", "Siapa yang bisa melihat"],
          ["pihak", "Layanan pihak ketiga"], ["simpan", "Lama penyimpanan"], ["hak", "Hakmu"], ["aman", "Keamanan"], ["ubah", "Perubahan kebijakan"],
        ]}
      >
        <section>
          <h2 id="data">1. Data yang kami simpan</h2>
          <ul>
            <li><strong>Akun:</strong> nama, email, nomor WhatsApp, dan kata sandi. Kata sandi disimpan dalam bentuk hash, bukan teks aslinya.</li>
            <li><strong>Profil UMKM:</strong> nama usaha, alamat lengkap, kelurahan, kota, titik lokasi usaha, dan produk (nama, harga, modal, masa simpan, PIRT, halal, foto).</li>
            <li><strong>Profil toko:</strong> nama, jenis, alamat, titik lokasi, foto toko, jam buka, komisi, dan kategori yang dicari.</li>
            <li><strong>Transaksi:</strong> pengantaran, kunjungan, nota, tagihan, pembayaran, dan bukti transfer bila diunggah. Saat mencatat pengantaran atau kunjungan, lokasi GPS perangkat ikut disimpan sebagai bukti kunjungan bila kamu mengizinkan.</li>
            <li><strong>Verifikasi akun:</strong> foto KTP, NIK, dan nama sesuai KTP.</li>
            <li><strong>Foto nota toko mandiri:</strong> foto yang kamu unggah untuk dibaca otomatis, disimpan sebagai bukti kunjungan.</li>
            <li><strong>Komunikasi:</strong> pesan ke CS, laporan pengguna, dan notifikasi.</li>
          </ul>
        </section>
        <section>
          <h2 id="guna">2. Untuk apa data dipakai</h2>
          <ul>
            <li>Menjalankan fitur: mencari toko terdekat, mencatat titipan, menghitung tagihan, dan mengirim notifikasi.</li>
            <li>Menghitung penilaian publik, misalnya persen laku dan ketepatan bayar, dari transaksi yang sudah dikonfirmasi.</li>
            <li>Memeriksa identitas untuk lencana Terverifikasi dan menindaklanjuti laporan.</li>
            <li>Menjawab pertanyaanmu ke CS.</li>
          </ul>
          <p>Kami tidak menjual data pribadi dan tidak memakainya untuk iklan.</p>
        </section>
        <section>
          <h2 id="lihat">3. Siapa yang bisa melihat</h2>
          <ul>
            <li><strong>Publik (tanpa masuk):</strong> nama usaha UMKM, kelurahan, kota, produk, dan penilaian; profil toko termasuk alamat dan titik lokasinya, supaya UMKM bisa datang.</li>
            <li><strong>Pengguna yang sudah masuk:</strong> nomor WhatsApp, untuk tombol chat WhatsApp.</li>
            <li><strong>Mitra transaksimu:</strong> rincian pengantaran, kunjungan, nota, dan tagihan yang melibatkan kalian berdua.</li>
            <li><strong>Hanya kamu:</strong> alamat lengkap dan titik lokasi UMKM, modal produk, pengeluaran, dan laporan keuangan.</li>
            <li><strong>Admin TitipJual:</strong> data yang perlu untuk verifikasi, laporan, dan chat CS. Setiap tindakan admin tercatat di log.</li>
          </ul>
        </section>
        <section>
          <h2 id="pihak">4. Layanan pihak ketiga</h2>
          <ul>
            <li><strong>Supabase:</strong> tempat basis data, berkas, dan login disimpan.</li>
            <li><strong>OpenStreetMap (Nominatim):</strong> saat kamu memilih titik di peta, koordinatnya dikirim dari peramban untuk mencari nama jalan, kelurahan, dan kota.</li>
            <li><strong>Anthropic (Claude):</strong> foto nota toko mandiri dikirim untuk dibaca angkanya. Fitur ini hanya berjalan bila kamu memakainya.</li>
            <li><strong>WhatsApp:</strong> tombol chat dan tautan nota membuka WhatsApp di perangkatmu. TitipJual tidak membaca percakapan WhatsApp.</li>
          </ul>
        </section>
        <section>
          <h2 id="simpan">5. Lama penyimpanan</h2>
          <ul>
            <li><strong>Foto KTP</strong> dihapus begitu admin menyetujui atau menolak verifikasi. NIK disamarkan saat itu juga sehingga hanya 4 angka terakhir yang tersisa.</li>
            <li><strong>Data transaksi</strong> disimpan selama akun aktif karena menjadi riwayat bersama dengan mitramu dan dasar penilaian.</li>
            <li><strong>Tautan nota WhatsApp</strong> berhenti berlaku setelah masa berlakunya habis atau nota lunas.</li>
          </ul>
        </section>
        <section>
          <h2 id="hak">6. Hakmu</h2>
          <ul>
            <li>Melihat dan memperbarui profil kapan saja di menu Akun.</li>
            <li>Menolak izin lokasi. Pencatatan tetap berjalan, hanya tanpa bukti lokasi.</li>
            <li>Meminta salinan atau penghapusan data lewat <a href="/bantuan/chat?topik=akun" className="font-semibold text-hijau-tua underline">chat CS</a> dengan topik Akun dan verifikasi. Data transaksi yang melibatkan pengguna lain tetap disimpan sebagai riwayat mereka, tetapi namamu dapat disamarkan.</li>
          </ul>
        </section>
        <section>
          <h2 id="aman">7. Keamanan</h2>
          <p>Setiap tabel dilindungi aturan akses per pengguna di basis data, foto KTP disimpan di penyimpanan privat, dan koneksi memakai HTTPS. CS TitipJual tidak pernah meminta kata sandi atau tautan dari email.</p>
        </section>
        <section>
          <h2 id="ubah">8. Perubahan kebijakan</h2>
          <p>Bila kebijakan ini berubah, tanggal berlaku di atas diperbarui dan perubahan penting diumumkan lewat notifikasi aplikasi.</p>
        </section>
      </DokumenHukum>
    </KerangkaPublik>
  );
}
