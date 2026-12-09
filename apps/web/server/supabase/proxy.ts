import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/lib/supabase/database.types";
import { envSupabasePublik, opsiCookie } from "@/lib/supabase/env";

// Dipanggil dari proxy.ts pada setiap permintaan halaman: menyegarkan token sesi
// yang hampir habis dan meneruskan cookie barunya ke browser dan ke halaman.
export async function perbaruiSesi(request: NextRequest) {
  const { url, kunci } = envSupabasePublik();
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(url, kunci, {
    cookieOptions: opsiCookie,
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(daftarCookie) {
        for (const { name, value } of daftarCookie) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of daftarCookie) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // Jangan menaruh kode lain di antara createServerClient dan getClaims:
  // getClaims memverifikasi token dan memicu penyegaran sesi bila perlu.
  const { data } = await supabase.auth.getClaims();
  const penggunaId = typeof data?.claims?.sub === "string" ? data.claims.sub : null;

  return { response, penggunaId };
}
