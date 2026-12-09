import type { EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { amankanLanjut } from "@/lib/auth/peran";
import { buatKlienServer } from "@/server/supabase/server";

// Tujuan tautan di email (konfirmasi akun dan atur ulang kata sandi). Dua bentuk tautan:
// - ?token_hash=...&type=email|recovery  (templat di supabase/templates, lintas perangkat)
// - ?code=...                            (templat bawaan PKCE, harus dibuka di browser yang sama)
// Token sekali pakai ini ditukar menjadi sesi (JWT + refresh token) di cookie.
export async function GET(request: NextRequest) {
  const parameter = request.nextUrl.searchParams;
  const tokenHash = parameter.get("token_hash");
  const jenis = parameter.get("type") as EmailOtpType | null;
  const kode = parameter.get("code");
  const lanjut = amankanLanjut(parameter.get("lanjut"));

  const supabase = await buatKlienServer();
  let berhasil = false;

  if (tokenHash && jenis) {
    const { error } = await supabase.auth.verifyOtp({ type: jenis, token_hash: tokenHash });
    berhasil = !error;
  } else if (kode) {
    const { error } = await supabase.auth.exchangeCodeForSession(kode);
    berhasil = !error;
  }

  if (!berhasil) redirect("/masuk?galat=konfirmasi");

  // Tautan lupa sandi: sesi pemulihan hanya dipakai untuk membuat kata sandi baru.
  if (jenis === "recovery") redirect("/atur-sandi");

  // /masuk mengarahkan pengguna yang sudah bersesi ke beranda perannya.
  redirect(lanjut ?? "/masuk");
}
