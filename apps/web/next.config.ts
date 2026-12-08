import type { NextConfig } from "next";

// Header keamanan untuk semua halaman.
// - frame-ancestors/X-Frame-Options: halaman tidak bisa disisipkan di situs lain (clickjacking).
// - form-action 'self': form hanya boleh dikirim ke TitipJual sendiri.
// - Permissions-Policy: kamera dan lokasi hanya untuk situs ini (foto produk, pin toko).
const headerKeamanan = [
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
  },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), geolocation=(self), microphone=()" },
  // Hanya berlaku saat diakses lewat HTTPS (hosting); diabaikan browser di http://localhost.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Hanya untuk `npm run dev`: izinkan membuka dev server dari HP lewat IP laptop di Wi-Fi
  // yang sama (misalnya http://192.168.1.5:3000). Tidak berpengaruh pada build produksi.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  experimental: {
    serverActions: {
      // Foto dikompres di browser sebelum dikirim. Batas ini menyisakan ruang untuk
      // foto yang gagal dikompres (maksimal 5 MB, sama dengan batas bucket Storage).
      bodySizeLimit: "6mb",
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: headerKeamanan }];
  },
};

export default nextConfig;
