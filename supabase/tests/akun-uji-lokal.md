# Akun uji lokal

Akun ini dibuat saat uji coba di browser pada 8 Desember 2026 dan hanya ada di Supabase lokal.
Semuanya hilang setelah `npx supabase db reset`; buat ulang lewat `/daftar` bila perlu.
Email `@contoh.test` tidak pernah terkirim keluar; buka di Mailpit.

| Email | Kata sandi | Peran | Kondisi |
| --- | --- | --- | --- |
| uji.umkm1@contoh.test | titipjual456 | UMKM | Onboarding lengkap (Dapur Uji, produk Keripik Tempe dengan foto). Sandi sudah diganti lewat alur lupa sandi. Terverifikasi lewat panel admin (9 Des, foto KTP contoh buatan). |
| uji.toko1@contoh.test | titipjual123 | Toko | Onboarding lengkap (Kedai Uji Sore, Gubeng, ada pin). |
| uji.umkm2@contoh.test | titipjual123 | UMKM | Onboarding lengkap lewat layar HP (Dapur Uji HP, produk Rempeyek Kacang tanpa foto). |

## Akun demo (dari `supabase/seed.sql`)

Dibuat otomatis oleh `npx supabase db reset`. Kata sandi ada di `supabase/seed.sql` (variabel `v_sandi`), sama untuk kedua akun.

| Peran | Email | Nama |
| --- | --- | --- |
| UMKM | demo.umkm@titipjual.test | Dapur Bu Sri |
| Toko | demo.toko@titipjual.test | Kedai Dimas |

## Akun admin

Sejak 15 Des 2026 `supabase/seed_ramai.sql` membuat **admin.lokal@contoh.test** (Admin Lokal) setiap `npx supabase db reset`. Kata sandinya sama dengan akun demo (`v_sandi` di `supabase/seed.sql`). Hanya untuk database lokal.

`admin@titipjual.test` dibuat pemilik lewat `/daftar`, lalu ditandai admin dengan SQL (lihat README). Kata sandinya tidak dicatat di sini.

Akun admin khusus uji lokal (dibuat 13 Des 2026 lewat SQL untuk uji alur laporan, hilang setelah `db reset`):

| Email | Kata sandi |
| --- | --- |
| uji.admin@contoh.test | ujiadmin29a3a570 |

Akun tes Playwright dari `supabase/seed_e2e.sql`: `e2e.umkm@contoh.test` (Dapur Uji) dan `e2e.toko@contoh.test` (Kedai Uji), kata sandi sama dengan akun demo.

Akun dummy dari `supabase/seed_ramai.sql` (`@contoh.titipjual.test`) memakai kata sandi yang sama dengan akun demo.
