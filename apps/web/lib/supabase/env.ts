// Variabel publik Supabase. Aman dibaca browser: URL proyek dan publishable key.
export function envSupabasePublik() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const kunci = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !kunci) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY belum diisi di apps/web/.env.local.",
    );
  }

  return { url, kunci };
}

// Opsi cookie sesi Supabase. Secure hanya di build produksi (HTTPS), agar login di
// `npm run dev` lewat http tetap berjalan. SameSite=Lax menolak cookie dikirim dari
// form situs lain (lapisan tambahan di atas pemeriksaan Origin bawaan Server Actions).
// Cookie tidak HttpOnly karena klien browser membutuhkannya untuk Realtime (chat dan
// notifikasi); risiko XSS ditekan oleh escaping bawaan React dan header keamanan.
export const opsiCookie = {
  path: "/",
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
};
