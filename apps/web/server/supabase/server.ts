import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/lib/supabase/database.types";
import { envSupabasePublik, opsiCookie } from "@/lib/supabase/env";

// Klien bersesi untuk Server Component, Server Action, dan Route Handler.
// Bertindak sebagai pengguna yang masuk, sehingga semua kueri tunduk pada RLS.
export async function buatKlienServer() {
  const { url, kunci } = envSupabasePublik();
  const penyimpananCookie = await cookies();

  return createServerClient<Database>(url, kunci, {
    cookieOptions: opsiCookie,
    cookies: {
      getAll() {
        return penyimpananCookie.getAll();
      },
      setAll(daftarCookie) {
        try {
          for (const { name, value, options } of daftarCookie) {
            penyimpananCookie.set(name, value, options);
          }
        } catch {
          // Server Component tidak dapat menulis cookie. Penyegaran sesi sudah
          // ditangani proxy.ts, jadi aman diabaikan di sini.
        }
      },
    },
  });
}
