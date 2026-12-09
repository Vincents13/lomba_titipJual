-- Tes profil menerima titipan: toko mengubah pengaturannya sendiri, pilihan dikunci,
-- dan pihak lain tidak bisa mengubahnya.
-- Jalankan: npx supabase test db

begin;

create extension if not exists pgtap with schema extensions;

select plan(7);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000f1', 'dimas4@contoh.test', '{"nama": "Dimas", "peran": "toko"}'),
  ('00000000-0000-0000-0000-0000000000f2', 'lain4@contoh.test', '{"nama": "Toko Lain", "peran": "toko"}'),
  ('00000000-0000-0000-0000-0000000000f3', 'sri4@contoh.test', '{"nama": "Bu Sri", "peran": "umkm"}');

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000f1", "role": "authenticated"}', true);
select public.simpan_profil_toko('Kedai Dimas', 'kafe', 'Jl. Gubeng 12', 'Gubeng', 'Surabaya',
  '{camilan}', -7.27, 112.75);

select lives_ok(
  $$ update public.toko
        set menerima_titipan = false,
            tipe_pengunjung = '{mahasiswa,pekerja_kantor}',
            jam_buka = '07.00–21.00',
            aturan_retur = 'Retur paling lambat 2 hari sebelum kedaluwarsa.'
      where id = '00000000-0000-0000-0000-0000000000f1' $$,
  'toko mengubah saklar, tipe pengunjung, jam buka, dan aturan retur miliknya'
);

select results_eq(
  $$ select menerima_titipan, tipe_pengunjung, jam_buka from public.toko
      where id = '00000000-0000-0000-0000-0000000000f1' $$,
  $$ values (false, '{mahasiswa,pekerja_kantor}'::text[], '07.00–21.00'::text) $$,
  'perubahan tersimpan'
);

select throws_ok(
  $$ update public.toko set tipe_pengunjung = '{turis_asing}'
      where id = '00000000-0000-0000-0000-0000000000f1' $$,
  '23514', null,
  'tipe pengunjung di luar pilihan ditolak'
);

select throws_ok(
  $$ update public.toko set jam_buka = 'pagi sampai malam'
      where id = '00000000-0000-0000-0000-0000000000f1' $$,
  '23514', null,
  'jam buka harus berformat 07.00–21.00'
);

select throws_ok(
  $$ update public.toko set lokasi_terverifikasi = true
      where id = '00000000-0000-0000-0000-0000000000f1' $$,
  '42501', null,
  'toko tidak bisa menandai lokasinya sendiri terverifikasi'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000f2", "role": "authenticated"}', true);
update public.toko set menerima_titipan = true where id = '00000000-0000-0000-0000-0000000000f1';

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000f3", "role": "authenticated"}', true);
update public.toko set menerima_titipan = true where id = '00000000-0000-0000-0000-0000000000f1';

select is(
  (select menerima_titipan from public.toko where id = '00000000-0000-0000-0000-0000000000f1'),
  false,
  'toko lain dan UMKM tidak bisa menyalakan saklar toko orang lain'
);

select is(
  (select count(*)::int from public.toko where id = '00000000-0000-0000-0000-0000000000f1'),
  1,
  'profil toko tetap bisa dibaca UMKM'
);

select * from finish();

rollback;
