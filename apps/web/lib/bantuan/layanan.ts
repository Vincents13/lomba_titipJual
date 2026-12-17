// Pilihan topik dan janji layanan CS yang tampil di Pusat bantuan dan chat CS.
// Jam layanan dan target balasan adalah usulan awal (15 Des 2026); ubah di sini bila pemilik menetapkan lain.

export const TOPIK_BANTUAN = ["tagihan", "titip", "akun", "laporan", "lainnya"] as const;
export type TopikBantuan = (typeof TOPIK_BANTUAN)[number];

export const LABEL_TOPIK_BANTUAN: Record<TopikBantuan, string> = {
  tagihan: "Tagihan dan pembayaran",
  titip: "Titip dan kunjungan",
  akun: "Akun dan verifikasi",
  laporan: "Laporkan pengguna",
  lainnya: "Lainnya",
};

export const STATUS_BANTUAN = {
  menunggu: { label: "Menunggu CS", kelas: "bg-tunggu-latar text-tunggu" },
  dibalas: { label: "Dibalas", kelas: "bg-hijau-lembut text-hijau-tua" },
  selesai: { label: "Selesai", kelas: "bg-netral-latar text-netral-teks" },
} as const;
export type StatusBantuan = keyof typeof STATUS_BANTUAN;

export const LAYANAN_CS = {
  jam: "Senin–Sabtu, 08.00–20.00 WIB",
  target: "Dibalas paling lambat 1×24 jam pada hari layanan",
};

export function adalahTopik(v: unknown): v is TopikBantuan {
  return typeof v === "string" && (TOPIK_BANTUAN as readonly string[]).includes(v);
}

export function adalahStatus(v: unknown): v is StatusBantuan {
  return typeof v === "string" && v in STATUS_BANTUAN;
}

// Apakah waktu `t` masuk jam layanan CS (Senin–Sabtu, 08.00–20.00 WIB). WIB = UTC+7 tanpa musim panas.
export function dalamJamLayanan(t: Date): boolean {
  const wib = new Date(t.getTime() + 7 * 3600_000);
  const hari = wib.getUTCDay(); // 0 = Minggu
  const jam = wib.getUTCHours();
  return hari !== 0 && jam >= 8 && jam < 20;
}

type TautanBantuan = { href: string; label: string };

// Balasan otomatis CS setelah pengguna memilih topik: apa yang perlu ditulis, petunjuk isian,
// dan artikel Pusat bantuan yang paling sering menjawab topik itu.
export const BALASAN_TOPIK: Record<TopikBantuan, { pesan: string; contoh: string; artikel: TautanBantuan[] }> = {
  tagihan: {
    pesan: "Soal tagihan, ya. Sebutkan nomor nota (NT-…) atau nama tokonya, lalu apa yang terjadi: belum dibayar, sudah dibayar tapi uang belum masuk, atau nominalnya berbeda.",
    contoh: "Contoh: NT-0012, toko bilang sudah transfer tapi belum masuk",
    artikel: [
      { href: "/bantuan?topik=uang-belum-masuk#uang-belum-masuk", label: "Toko bilang sudah bayar, tetapi uang belum masuk" },
      { href: "/bantuan?topik=tagihan#tagihan", label: "Kapan tagihan dianggap dibayar tepat waktu?" },
    ],
  },
  titip: {
    pesan: "Soal titipan atau kunjungan. Sebutkan nama toko dan tanggal kunjungannya. Bila jumlahnya tidak sesuai, tulis jumlah yang benar per produk.",
    contoh: "Contoh: Kedai Dimas 12 Des, Keripik dibawa pulang 8 bukan 10",
    artikel: [
      { href: "/bantuan?topik=hitungan-beda#hitungan-beda", label: "Jumlah kunjungan tidak sesuai" },
      { href: "/bantuan?topik=komisi#komisi", label: "Apa itu komisi minimal toko?" },
    ],
  },
  akun: {
    pesan: "Soal akun atau verifikasi. Ceritakan kendalanya, misalnya tidak bisa masuk, ingin mengganti data, atau verifikasi ditolak. Jangan kirim kata sandi, foto KTP, atau NIK lewat chat ini. Verifikasi hanya lewat Akun, Verifikasi akun.",
    contoh: "Contoh: verifikasi saya ditolak, alasannya foto buram",
    artikel: [
      { href: "/bantuan?topik=lupa-sandi#lupa-sandi", label: "Lupa kata sandi atau tidak bisa masuk" },
      { href: "/bantuan?topik=terverifikasi#terverifikasi", label: "Cara mendapat lencana Terverifikasi" },
    ],
  },
  laporan: {
    pesan: "Mau melaporkan pengguna? Sebutkan nama toko atau UMKM-nya dan apa yang terjadi. Sertakan nomor nota bila ada. Identitasmu tidak diberitahukan kepada yang dilaporkan.",
    contoh: "Contoh: Warung X tidak membayar tagihan NT-0020 sejak 2 minggu",
    artikel: [{ href: "/bantuan?topik=lapor#lapor", label: "Melapor lewat tombol Laporkan di profil" }],
  },
  lainnya: {
    pesan: "Silakan ceritakan pertanyaan atau masukanmu. Kami baca semuanya.",
    contoh: "Tulis pesan…",
    artikel: [],
  },
};
