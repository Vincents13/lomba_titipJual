-- Tes chat kemitraan setelah alur v2: chat di dalam aplikasi diganti tombol WhatsApp.
-- Pesan lama tetap terbaca para pihak, tetapi tidak ada pesan baru dan tidak ada pemicu notifikasi.
-- Jalankan: npx supabase test db

begin;

create extension if not exists pgtap with schema extensions;

select plan(4);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000c1', 'sri6@contoh.test', '{"nama": "Bu Sri", "peran": "umkm"}'),
  ('00000000-0000-0000-0000-0000000000c2', 'dimas6@contoh.test', '{"nama": "Dimas", "peran": "toko"}'),
  ('00000000-0000-0000-0000-0000000000c3', 'rina6@contoh.test', '{"nama": "Rina", "peran": "umkm"}');

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000c2", "role": "authenticated"}', true);
select public.simpan_profil_toko('Kedai Dimas', 'kafe', 'Jl. Gubeng 12', 'Gubeng', 'Surabaya',
  '{camilan}', -7.27, 112.75);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000c1", "role": "authenticated"}', true);
select public.simpan_profil_umkm('Dapur Bu Sri', 'lebih_2_tahun', 'kurang_5_juta', 'Rungkut Kidul', 'Surabaya',
  -7.31, 112.78);
select public.buat_produk('Keripik Tempe', 'camilan', 12000, 9600, 60);
select set_config('uji.kemitraan', public.ajukan_kemitraan(
  '00000000-0000-0000-0000-0000000000c2',
  jsonb_build_array(jsonb_build_object(
    'produk_id', (select id from public.produk where umkm_id = '00000000-0000-0000-0000-0000000000c1'),
    'harga_jual', 12000, 'harga_setor', 9600)),
  'saat_kunjungan', null, null, 'Barang rusak tidak ditagih.', null, 'Halo Kak, saya mau titip.')::text, true);

reset role;
select hasnt_trigger('public', 'pesan', 'pesan_notifikasi', 'pemicu notifikasi chat sudah dilepas');
set local role authenticated;

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000c2", "role": "authenticated"}', true);
select throws_ok(
  $$ insert into public.pesan (kemitraan_id, isi) values (current_setting('uji.kemitraan')::uuid, 'Siap Bu') $$,
  '42501', null,
  'toko tidak bisa mengirim pesan baru'
);
select is(
  (select count(*)::int from public.pesan where kemitraan_id = current_setting('uji.kemitraan')::uuid),
  1,
  'pesan lama yang ikut pengajuan tetap terbaca toko'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000c3", "role": "authenticated"}', true);
select is(
  (select count(*)::int from public.pesan where kemitraan_id = current_setting('uji.kemitraan')::uuid),
  0,
  'akun lain tetap tidak bisa membaca pesan kemitraan orang lain'
);

select * from finish();

rollback;
