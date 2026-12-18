import type { Metadata } from "next";
import { KerangkaPublik } from "@/components/alur/jelajah";
import { DokumenHukum } from "@/components/bantuan/dokumen-hukum";
import { ambilPengguna } from "@/server/auth/sesi";

export const metadata: Metadata = { title: "Syarat Layanan · TitipJual" };

export default async function SyaratLayanan() {
  const pengguna = await ambilPengguna();
  return (
    <KerangkaPublik pengguna={pengguna}>
      <DokumenHukum
        judul="Syarat Layanan"
        berlaku="16 Desember 2026"
        ringkas="Dengan mendaftar dan memakai TitipJual, kamu menyetujui syarat berikut. Syarat ini mengatur hubungan antara kamu dan TitipJual, bukan kesepakatan dagang antara UMKM dan toko."
        pasangan={{ href: "/privasi", nama: "Kebijakan Privasi" }}
        isi={[
          ["layanan", "Apa itu TitipJual"], ["akun", "Akun"], ["umkm", "Kewajiban UMKM"], ["toko", "Kewajiban toko"],
          ["uang", "Uang dan tagihan"], ["sengketa", "Selisih dan sengketa"], ["larangan", "Yang dilarang"], ["batas", "Batas tanggung jawab"], ["ubah", "Perubahan syarat"],
        ]}
      >
        <section>
          <h2 id="layanan">1. Apa itu TitipJual</h2>
          <p>TitipJual adalah alat pencatat titip jual (konsinyasi): UMKM menitipkan produk ke toko, toko menjual, lalu yang laku dibayar ke UMKM. TitipJual mempertemukan dan mencatat, tetapi <strong>bukan pihak dalam jual beli</strong> dan tidak memiliki barang yang dititipkan.</p>
        </section>
        <section>
          <h2 id="akun">2. Akun</h2>
          <ul>
            <li>Isi data yang benar dan jaga kerahasiaan kata sandimu. Semua yang dilakukan lewat akunmu menjadi tanggung jawabmu.</li>
            <li>Peran (UMKM atau toko) dipilih sekali saat daftar dan tidak bisa diganti.</li>
            <li>Lencana Terverifikasi hanya menunjukkan admin sudah memeriksa identitas, bukan jaminan mutu produk atau kejujuran pengguna.</li>
          </ul>
        </section>
        <section>
          <h2 id="umkm">3. Kewajiban UMKM</h2>
          <ul>
            <li>Menitip produk yang aman dikonsumsi, sesuai izin edar (misalnya PIRT) dan keterangan halal yang dicantumkan.</li>
            <li>Menetapkan harga jual dan harga setor di Produk saya. Harga itu berlaku sama di semua toko dan terkunci pada setiap pengantaran.</li>
            <li>Mencatat kunjungan dengan jujur dan mengambil sisa barang sesuai lama titip yang disepakati.</li>
          </ul>
        </section>
        <section>
          <h2 id="toko">4. Kewajiban toko</h2>
          <ul>
            <li>Menyimpan dan menjual barang titipan dengan wajar, serta tidak mengubah harga jual tanpa persetujuan UMKM.</li>
            <li>Memeriksa setiap kunjungan dan menekan Sesuai atau Ada yang tidak sesuai dengan jujur.</li>
            <li>Membayar tagihan sesuai jadwal bayar yang disetujui saat menerima titipan pertama.</li>
          </ul>
        </section>
        <section>
          <h2 id="uang">5. Uang dan tagihan</h2>
          <p>Pembayaran dilakukan langsung antara toko dan UMKM, tunai atau transfer. TitipJual tidak menerima, menyimpan, atau meneruskan uang. Tagihan lunas bila UMKM menekan Uang sudah diterima, atau otomatis setelah batas hari yang tertulis di Pusat bantuan bila UMKM tidak menanggapi.</p>
        </section>
        <section>
          <h2 id="sengketa">6. Selisih dan sengketa</h2>
          <p>Selisih jumlah diselesaikan lewat sanggah dan revisi di aplikasi; masalah pembayaran lewat tombol Belum diterima. Riwayat perubahan disimpan dan dapat dipakai kedua pihak sebagai bukti. CS dapat membantu menjelaskan catatan, tetapi keputusan akhir dan penyelesaian hukum tetap antara UMKM dan toko.</p>
        </section>
        <section>
          <h2 id="larangan">7. Yang dilarang</h2>
          <ul>
            <li>Memakai data atau identitas palsu, termasuk saat verifikasi.</li>
            <li>Menitip atau menjual barang terlarang, berbahaya, atau kedaluwarsa.</li>
            <li>Mengirim spam, menipu, atau melecehkan pengguna lain.</li>
            <li>Mengakali sistem, misalnya mencoba membaca data pengguna lain.</li>
          </ul>
          <p>Admin dapat menindaklanjuti laporan, mencabut lencana Terverifikasi, dan menonaktifkan akun yang melanggar.</p>
        </section>
        <section>
          <h2 id="batas">8. Batas tanggung jawab</h2>
          <p>Angka di TitipJual (persen laku, saran produksi, laporan) dihitung dari catatan pengguna dan bersifat bantuan, bukan jaminan hasil penjualan. TitipJual tidak bertanggung jawab atas kerugian akibat barang, pembayaran, atau kesepakatan di luar aplikasi.</p>
        </section>
        <section>
          <h2 id="ubah">9. Perubahan syarat</h2>
          <p>Bila syarat ini berubah, tanggal berlaku diperbarui dan perubahan penting diumumkan lewat notifikasi. Tetap memakai TitipJual setelah itu berarti kamu menyetujui syarat yang baru.</p>
        </section>
      </DokumenHukum>
    </KerangkaPublik>
  );
}
