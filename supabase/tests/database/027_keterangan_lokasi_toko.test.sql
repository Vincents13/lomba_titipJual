-- Tes keterangan lokasi toko: tersimpan, bisa dihapus, dibatasi 120 karakter, dan terbaca publik.
-- Jalankan: npx supabase test db
-- Semua perubahan dibatalkan di akhir (rollback).

begin;

create extension if not exists pgtap with schema extensions;

select plan(6);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000027a1', 'kantin27@contoh.test',
    '{"nama": "Pak Kantin", "peran": "toko", "no_wa": "6281234500027"}');

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000027a1", "role": "authenticated"}', true);

select lives_ok(
  $$ select public.simpan_profil_toko('Kantin Kampus', 'kantin', 'Jl. Ngagel Jaya Tengah 73',
       'Baratajaya', 'Surabaya', '{camilan}', -7.2913, 112.7582, null, null, null, null,
       '  Di dalam kampus ISTTS, sebelah parkiran motor  ') $$,
  'toko menyimpan profil beserta keterangan lokasi'
);

select is(
  (select keterangan_lokasi from public.toko where id = '00000000-0000-0000-0000-0000000027a1'),
  'Di dalam kampus ISTTS, sebelah parkiran motor',
  'spasi di awal dan akhir keterangan lokasi dibuang'
);

select throws_ok(
  format($$ select public.simpan_profil_toko('Kantin Kampus', 'kantin', 'Jl. Ngagel Jaya Tengah 73',
       'Baratajaya', 'Surabaya', '{camilan}', null, null, null, null, null, null, %L) $$, repeat('a', 121)),
  '23514', null,
  'keterangan lokasi lebih dari 120 karakter ditolak'
);

select lives_ok(
  $$ select public.simpan_profil_toko('Kantin Kampus', 'kantin', 'Jl. Ngagel Jaya Tengah 73',
       'Baratajaya', 'Surabaya', '{camilan}', null, null, null, null, null, null, '   ') $$,
  'toko mengosongkan keterangan lokasi'
);

select is(
  (select keterangan_lokasi from public.toko where id = '00000000-0000-0000-0000-0000000027a1'),
  null,
  'keterangan lokasi kosong disimpan sebagai null'
);

reset role;

set local role anon;
select is(
  (select count(*)::int from public.toko where id = '00000000-0000-0000-0000-0000000027a1' and keterangan_lokasi is null),
  1,
  'pengunjung tanpa login dapat membaca kolom keterangan lokasi'
);

select * from finish();
rollback;
