import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

// next/font mengunduh font saat build lalu menyajikannya dari server sendiri,
// sehingga browser pengguna tidak menghubungi Google. Lisensi OFL (docs/ASET.md).
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "TitipJual",
  description: "Pencatatan titip jual makanan dan minuman untuk UMKM dan toko.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Agar tombol bawah bisa memakai area aman (poni dan garis gestur HP).
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={jakarta.variable}>
      <body>{children}</body>
    </html>
  );
}
