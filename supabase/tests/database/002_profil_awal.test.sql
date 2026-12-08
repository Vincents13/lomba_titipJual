-- Tes profil awal: nomor WA dari pendaftaran, simpan profil UMKM/toko, dan produk pertama.
-- Jalankan: npx supabase test db
-- Semua perubahan dibatalkan di akhir (rollback).

begin;

create extension if not exists pgtap with schema extensions;

select plan(16);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000c1', 'sri2@contoh.test',
    '{"nama": "Bu Sri", "peran": "umkm", "no_wa": "6281234567890"}'),
  ('00000000-0000-0000-0000-0000000000c2', 'dimas2@contoh.test',
    '{"nama": "Dimas", "peran": "toko", "no_wa": "bukan-nomor"}');

select is(
  (select no_wa from public.profiles where id = '00000000-0000-0000-0000-0000000000c1'),
  '6281234567890',
  'nomor WA dari pendaftaran tersimpan di profil'
);

select is(
  (select no_wa from public.profiles where id = '00000000-0000-0000-0000-0000000000c2'),
  null,
  'nomor WA yang formatnya salah diabaikan tanpa menggagalkan pendaftaran'
);

-- ---------------------------------------------------------------------------
-- Sebagai Bu Sri (UMKM)
-- ---------------------------------------------------------------------------

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000c1", "role": "authenticated"}', true);

select lives_ok(
  $$ select public.simpan_profil_umkm('Dapur Bu Sri', '1_2_tahun', '5_25_juta',
       'Rungkut Kidul', 'Surabaya', -7.3305, 112.7848) $$,
  'UMKM menyimpan profil awal beserta lokasi'
);

select lives_ok(
  $$ select public.simpan_profil_umkm('Keripik Bu Sri', '1_2_tahun', '5_25_juta',
       'Rungkut Kidul', 'Surabaya') $$,
  'UMKM mengubah profil awal tanpa mengirim ulang lokasi'
);

select results_eq(
  $$ select u.nama_usaha, p.lokasi is not null
       from public.umkm u join public.umkm_privat p on p.umkm_id = u.id $$,
  $$ values ('Keripik Bu Sri'::text, true) $$,
  'perubahan profil tersimpan dan lokasi lama tetap ada'
);

select lives_ok(
  $$ select public.buat_produk('Keripik Tempe', 'camilan', 12000, 9600, 60, 6500) $$,
  'UMKM membuat produk pertama beserta modal'
);

select throws_ok(
  $$ select public.buat_produk('Keripik Mahal', 'camilan', 10000, 12000, 60) $$,
  '23514', null,
  'harga setor tidak boleh lebih besar dari harga jual'
);

select throws_ok(
  $$ select public.buat_produk('Keripik Curian', 'camilan', 12000, 9600, 60, null, null, null,
       '00000000-0000-0000-0000-0000000000c2/foto.jpg') $$,
  '22023', null,
  'foto produk tidak boleh menunjuk folder pengguna lain'
);

select throws_ok(
  $$ select public.simpan_profil_toko('Toko Palsu', 'kafe', 'Jl. Contoh 1', 'Gubeng', 'Surabaya',
       '{camilan}', -7.27, 112.75) $$,
  '42501', null,
  'akun UMKM tidak dapat membuat profil toko'
);

-- ---------------------------------------------------------------------------
-- Sebagai Dimas (toko)
-- ---------------------------------------------------------------------------

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000c2", "role": "authenticated"}', true);

select throws_ok(
  $$ select public.simpan_profil_umkm('Usaha Palsu', 'kurang_1_tahun', 'kurang_5_juta',
       'Gubeng', 'Surabaya') $$,
  '42501', null,
  'akun toko tidak dapat membuat profil UMKM'
);

select throws_ok(
  $$ select public.simpan_profil_toko('Kedai Kopi Sore Teduh', 'kafe', 'Jl. Contoh No. 1',
       'Gubeng', 'Surabaya', '{camilan}') $$,
  '22023', null,
  'profil toko wajib punya lokasi'
);

select lives_ok(
  $$ select public.simpan_profil_toko('Kedai Kopi Sore Teduh', 'kafe', 'Jl. Contoh No. 1',
       'Gubeng', 'Surabaya', '{camilan,minuman}', -7.2756, 112.7508, 20::smallint,
       'mingguan', '30_50') $$,
  'toko menyimpan profil awal'
);

select lives_ok(
  $$ select public.simpan_profil_toko('Kedai Kopi Sore Teduh', 'kafe', 'Jl. Contoh No. 1',
       'Gubeng', 'Surabaya', '{camilan,minuman,kue_basah}') $$,
  'toko mengubah profil tanpa menandai ulang pin, pin lama dipakai'
);

select throws_ok(
  $$ select public.simpan_profil_toko('Kedai Kopi Sore Teduh', 'kafe', 'Jl. Contoh No. 1',
       'Gubeng', 'Surabaya', '{camilan}', -7.2756, 112.7508, 95::smallint) $$,
  '23514', null,
  'komisi di atas 90 persen ditolak'
);

select is(
  (select count(*)::int from public.umkm_privat),
  0,
  'toko tidak dapat membaca omzet dan lokasi rumah UMKM'
);

-- ---------------------------------------------------------------------------
-- Tanpa login
-- ---------------------------------------------------------------------------

set local role anon;
select set_config('request.jwt.claims', '{"role": "anon"}', true);

select throws_ok(
  $$ select public.simpan_profil_umkm('Anonim', 'kurang_1_tahun', 'kurang_5_juta',
       'Gubeng', 'Surabaya') $$,
  '42501', null,
  'pengunjung tanpa login tidak dapat menjalankan fungsi profil'
);

select * from finish();
rollback;
