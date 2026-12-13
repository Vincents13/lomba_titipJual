import { NextResponse, type NextRequest } from "next/server";
import { perbaruiSesi } from "@/server/supabase/proxy";

// Proxy (nama baru middleware di Next.js 16) hanya melakukan dua hal:
// 1. menyegarkan sesi Supabase di cookie;
// 2. pemeriksaan optimistis: area login tanpa sesi diarahkan ke /masuk.
// Pemeriksaan peran ada di layout (server/auth/sesi.ts) dan hak akses data dijaga RLS.
// Setiap Server Action tetap memeriksa sesi sendiri, jangan mengandalkan proxy.

const AREA_LOGIN = ["/umkm", "/toko", "/admin", "/pilih-peran", "/atur-sandi"];

function butuhLogin(pathname: string) {
  return AREA_LOGIN.some((awalan) => pathname === awalan || pathname.startsWith(`${awalan}/`));
}

export async function proxy(request: NextRequest) {
  const { response, penggunaId } = await perbaruiSesi(request);
  const { pathname, search } = request.nextUrl;

  if (!penggunaId && butuhLogin(pathname)) {
    const tujuan = request.nextUrl.clone();
    tujuan.pathname = "/masuk";
    tujuan.search = "";
    tujuan.searchParams.set("lanjut", `${pathname}${search}`);

    const alihkan = NextResponse.redirect(tujuan);
    // Bawa cookie sesi yang mungkin baru disegarkan atau dihapus.
    for (const cookie of response.cookies.getAll()) {
      alihkan.cookies.set(cookie);
    }
    return alihkan;
  }

  return response;
}

export const config = {
  matcher: [
    // Semua jalur kecuali file statis, optimasi gambar, dan gambar di public/.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
