import type { buatKlienBrowser } from "./browser";

// Pasang token sesi ke Realtime sebelum bergabung ke kanal. Tanpa ini Realtime menganggap
// pengguna anonim dan RLS menolak langganan postgres_changes ("invalid column for filter").
export async function siapkanRealtime(supabase: ReturnType<typeof buatKlienBrowser>) {
  const { data } = await supabase.auth.getSession();
  await supabase.realtime.setAuth(data.session?.access_token ?? null);
}
