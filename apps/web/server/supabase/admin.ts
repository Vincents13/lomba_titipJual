import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { envSupabasePublik } from "@/lib/supabase/env";

// Klien admin dengan kunci rahasia: melewati RLS dan dapat memakai Auth Admin API.
// Hanya untuk operasi server yang sudah diperiksa hak aksesnya sebelumnya (verifikasi akun,
// tautan nota WA). Jangan pernah dipakai untuk kueri atas nama pengguna.
export function buatKlienAdmin() {
  const { url } = envSupabasePublik();
  const kunciRahasia = process.env.SUPABASE_SECRET_KEY;
  if (!kunciRahasia) {
    throw new Error("SUPABASE_SECRET_KEY belum diisi di apps/web/.env (hanya server).");
  }
  return createClient<Database>(url, kunciRahasia, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
