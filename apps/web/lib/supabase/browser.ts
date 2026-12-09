import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";
import { envSupabasePublik, opsiCookie } from "./env";

// Klien untuk Client Component, misalnya langganan Realtime chat dan notifikasi.
// Hak aksesnya sama dengan pengguna yang masuk dan dibatasi RLS.
export function buatKlienBrowser() {
  const { url, kunci } = envSupabasePublik();
  return createBrowserClient<Database>(url, kunci, { cookieOptions: opsiCookie });
}
