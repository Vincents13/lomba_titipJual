-- Tes mode demo: pasangan akun hanya terbaca oleh akun demo yang dipasangkan, dan email
-- serta kata sandi akun demo tidak bisa diubah lewat Auth API.
-- Jalankan: npx supabase test db

begin;

create extension if not exists pgtap with schema extensions;

select plan(9);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000000081', 'demo-u8@contoh.test', '{"nama": "Demo UMKM", "peran": "umkm"}'),
  ('00000000-0000-0000-0000-000000000082', 'demo-t8@contoh.test', '{"nama": "Demo Toko", "peran": "toko"}'),
  ('00000000-0000-0000-0000-000000000083', 'biasa8@contoh.test', '{"nama": "Akun Biasa", "peran": "toko"}');

update public.profiles set is_demo = true
 where id in ('00000000-0000-0000-0000-000000000081', '00000000-0000-0000-0000-000000000082');
insert into privat.pasangan_demo (umkm_id, toko_id)
values ('00000000-0000-0000-0000-000000000081', '00000000-0000-0000-0000-000000000082');

set local role authenticated;

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000000081", "role": "authenticated"}', true);
select results_eq(
  $$ select email, peran::text from public.akun_pasangan_demo() $$,
  $$ values ('demo-t8@contoh.test', 'toko') $$,
  'akun demo UMKM melihat akun toko pasangannya'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000000082", "role": "authenticated"}', true);
select results_eq(
  $$ select email, peran::text from public.akun_pasangan_demo() $$,
  $$ values ('demo-u8@contoh.test', 'umkm') $$,
  'akun demo toko melihat akun UMKM pasangannya'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000000083", "role": "authenticated"}', true);
select is_empty($$ select * from public.akun_pasangan_demo() $$, 'akun biasa tidak mendapat akun mana pun');

select throws_ok($$ select * from privat.pasangan_demo $$, '42501', null, 'tabel pasangan tidak bisa dibaca langsung');

-- Bila salah satu akun kehilangan tanda demo, perpindahan tidak lagi tersedia.
reset role;
update public.profiles set is_demo = false where id = '00000000-0000-0000-0000-000000000082';
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000000081", "role": "authenticated"}', true);
select is_empty($$ select * from public.akun_pasangan_demo() $$, 'pasangan yang bukan akun demo tidak dikembalikan');

reset role;
update public.profiles set is_demo = true where id = '00000000-0000-0000-0000-000000000082';

set local role anon;
select throws_ok($$ select * from public.akun_pasangan_demo() $$, '42501', null, 'anon tidak bisa memanggil');

-- Perubahan kata sandi (misalnya lewat Auth API) ditolak untuk akun demo.
reset role;
select throws_ok(
  $$ update auth.users set encrypted_password = 'ganti' where id = '00000000-0000-0000-0000-000000000081' $$,
  '42501', 'Akun demo tidak dapat diubah email atau kata sandinya.',
  'kata sandi akun demo tidak bisa diubah'
);
select lives_ok(
  $$ update auth.users set encrypted_password = 'ganti' where id = '00000000-0000-0000-0000-000000000083' $$,
  'akun biasa tetap bisa mengganti kata sandi'
);
set local titipjual.ubah_akun_demo = 'on';
select lives_ok(
  $$ update auth.users set encrypted_password = 'ganti' where id = '00000000-0000-0000-0000-000000000081' $$,
  'admin dapat mengubahnya setelah menyalakan titipjual.ubah_akun_demo'
);

select * from finish();
rollback;
