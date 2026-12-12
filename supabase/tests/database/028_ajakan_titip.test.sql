-- Tes ajakan titip: toko mengajak UMKM, UMKM mengajukan atau menolak, dan batas anti-spam.
-- Jalankan: npx supabase test db
-- Semua perubahan dibatalkan di akhir (rollback).

begin;

create extension if not exists pgtap with schema extensions;

select plan(17);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000028a1', 'sri28@contoh.test',
    '{"nama": "Bu Sri", "peran": "umkm", "no_wa": "6281234502801"}'),
  ('00000000-0000-0000-0000-0000000028a2', 'dimas28@contoh.test',
    '{"nama": "Dimas", "peran": "toko", "no_wa": "6281234502802"}'),
  ('00000000-0000-0000-0000-0000000028a3', 'rina28@contoh.test',
    '{"nama": "Rina", "peran": "umkm", "no_wa": "6281234502803"}');

-- Profil dan produk UMKM
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000028a1", "role": "authenticated"}', true);
select public.simpan_profil_umkm('Dapur Bu Sri 28', '1_2_tahun', '5_25_juta', 'Rungkut Kidul', 'Surabaya', -7.33, 112.78);
select public.buat_produk('Keripik Tempe 28', 'camilan', 12000, 9600, 60, 6500);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000028a3", "role": "authenticated"}', true);
select public.simpan_profil_umkm('Dapur Rina 28', 'kurang_1_tahun', 'kurang_5_juta', 'Gubeng', 'Surabaya', -7.27, 112.75);

-- Profil toko
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000028a2", "role": "authenticated"}', true);
select public.simpan_profil_toko('Kedai Dimas 28', 'kafe', 'Jl. Gubeng 12', 'Gubeng', 'Surabaya',
  '{camilan}', -7.2756, 112.7508);

-- ---------------------------------------------------------------------------
-- UMKM tidak bisa mengajak; toko bisa
-- ---------------------------------------------------------------------------

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000028a1", "role": "authenticated"}', true);
select throws_ok(
  $$ select public.ajak_titip('00000000-0000-0000-0000-0000000028a3') $$,
  '42501', null,
  'akun UMKM tidak dapat mengirim ajakan titip'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000028a2", "role": "authenticated"}', true);

select throws_ok(
  $$ select public.ajak_titip('00000000-0000-0000-0000-0000000028a1',
       (select id from public.produk where nama = 'Keripik Tempe 28'), repeat('x', 301)) $$,
  '22023', null,
  'pesan ajakan lebih dari 300 karakter ditolak'
);

select lives_ok(
  $$ select public.ajak_titip('00000000-0000-0000-0000-0000000028a1',
       (select id from public.produk where nama = 'Keripik Tempe 28'), 'Rak camilan kami masih kosong.') $$,
  'toko mengajak UMKM untuk satu produk beserta pesan'
);

select throws_ok(
  $$ select public.ajak_titip('00000000-0000-0000-0000-0000000028a1') $$,
  '23505', null,
  'ajakan kedua ke UMKM yang sama ditolak selama yang pertama menunggu'
);

select throws_ok(
  $$ select public.ajak_titip('00000000-0000-0000-0000-0000000028a3',
       (select id from public.produk where nama = 'Keripik Tempe 28')) $$,
  '22023', null,
  'produk harus milik UMKM yang diajak'
);

-- Saklar menerima titipan mati: tidak bisa mengajak
update public.toko set menerima_titipan = false where id = '00000000-0000-0000-0000-0000000028a2';
select throws_ok(
  $$ select public.ajak_titip('00000000-0000-0000-0000-0000000028a3') $$,
  'P0001', null,
  'toko yang tidak menerima titipan tidak dapat mengajak'
);
update public.toko set menerima_titipan = true where id = '00000000-0000-0000-0000-0000000028a2';

select lives_ok(
  $$ select public.ajak_titip('00000000-0000-0000-0000-0000000028a3') $$,
  'toko mengajak UMKM lain tanpa memilih produk'
);

-- ---------------------------------------------------------------------------
-- Notifikasi dan hak baca
-- ---------------------------------------------------------------------------

reset role;
select is(
  (select tautan like '/umkm/kemitraan/ajukan?ajakan=%' and isi like 'Kedai Dimas 28 ingin menerima titipan Keripik Tempe 28.%'
     from public.notifikasi
    where penerima_id = '00000000-0000-0000-0000-0000000028a1' and jenis = 'ajakan_titip'),
  true,
  'UMKM mendapat notifikasi ajakan berisi nama toko, produk, dan tautan ke form pengajuan'
);

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000028a3", "role": "authenticated"}', true);
select is(
  (select count(*)::int from public.ajakan_titip),
  1,
  'UMKM hanya melihat ajakan untuk dirinya sendiri'
);

-- ---------------------------------------------------------------------------
-- UMKM menolak; toko belum boleh mengajak lagi
-- ---------------------------------------------------------------------------

select lives_ok(
  $$ select public.tolak_ajakan((select id from public.ajakan_titip)) $$,
  'UMKM menolak ajakan'
);

select throws_ok(
  $$ select public.tolak_ajakan((select id from public.ajakan_titip)) $$,
  'P0001', null,
  'ajakan yang sudah dijawab tidak dapat ditolak lagi'
);

reset role;
select is(
  (select count(*)::int from public.notifikasi
    where penerima_id = '00000000-0000-0000-0000-0000000028a2' and jenis = 'ajakan_ditolak'),
  1,
  'toko mendapat notifikasi saat ajakan ditolak'
);

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000028a2", "role": "authenticated"}', true);
select throws_ok(
  $$ select public.ajak_titip('00000000-0000-0000-0000-0000000028a3') $$,
  'P0001', null,
  'toko belum boleh mengajak lagi kurang dari 7 hari setelah ditolak'
);

-- Penolakan sudah lewat 7 hari: boleh mengajak lagi
reset role;
update public.ajakan_titip set dijawab_pada = now() - interval '8 days'
 where umkm_id = '00000000-0000-0000-0000-0000000028a3';
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000028a2", "role": "authenticated"}', true);
select lives_ok(
  $$ select public.ajak_titip('00000000-0000-0000-0000-0000000028a3') $$,
  'toko boleh mengajak lagi setelah 7 hari'
);

-- ---------------------------------------------------------------------------
-- UMKM mengajukan titip ke toko yang mengajak: ajakan diterima
-- ---------------------------------------------------------------------------

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000028a1", "role": "authenticated"}', true);
select public.ajukan_kemitraan(
  '00000000-0000-0000-0000-0000000028a2',
  jsonb_build_array(jsonb_build_object(
    'produk_id', (select id from public.produk where nama = 'Keripik Tempe 28'),
    'harga_jual', 12000, 'harga_setor', 9600)),
  'h_plus', 7);

select is(
  (select status from public.ajakan_titip where umkm_id = '00000000-0000-0000-0000-0000000028a1'),
  'diterima',
  'pengajuan UMKM ke toko yang mengajak menandai ajakan sebagai diterima'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000028a2", "role": "authenticated"}', true);
select throws_ok(
  $$ select public.ajak_titip('00000000-0000-0000-0000-0000000028a1') $$,
  '23505', null,
  'toko tidak dapat mengajak UMKM yang sudah punya pengajuan berjalan dengannya'
);

-- Ajakan menunggu lebih dari 14 hari kedaluwarsa dan tidak menghalangi ajakan baru
reset role;
update public.ajakan_titip set dibuat_pada = now() - interval '15 days'
 where umkm_id = '00000000-0000-0000-0000-0000000028a3' and status = 'menunggu';
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000028a2", "role": "authenticated"}', true);
select lives_ok(
  $$ select public.ajak_titip('00000000-0000-0000-0000-0000000028a3') $$,
  'ajakan menunggu yang lebih dari 14 hari kedaluwarsa, ajakan baru boleh dikirim'
);

select * from finish();
rollback;
