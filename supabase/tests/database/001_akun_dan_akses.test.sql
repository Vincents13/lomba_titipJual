-- Tes skema awal: profil dari trigger Auth, peran, dan RLS katalog serta kemitraan.
-- Jalankan: npx supabase test db
-- Semua perubahan dibatalkan di akhir (rollback).

begin;

create extension if not exists pgtap with schema extensions;

select plan(25);

-- ---------------------------------------------------------------------------
-- Akun uji
--   u1 Bu Sri (UMKM, mencoba menyelundupkan is_admin lewat metadata)
--   u2 Dimas (toko)
--   u3 UMKM lain
--   u4 akun tanpa peran
-- ---------------------------------------------------------------------------

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', 'sri@contoh.test',
    '{"nama": "Bu Sri", "peran": "umkm", "is_admin": true}'),
  ('00000000-0000-0000-0000-0000000000a2', 'dimas@contoh.test',
    '{"nama": "Dimas", "peran": "toko"}'),
  ('00000000-0000-0000-0000-0000000000a3', 'lain@contoh.test',
    '{"nama": "UMKM Lain", "peran": "umkm"}'),
  ('00000000-0000-0000-0000-0000000000a4', 'tanpaperan@contoh.test', '{}');

select is(
  (select peran::text from public.profiles where id = '00000000-0000-0000-0000-0000000000a1'),
  'umkm',
  'trigger membuat profil dengan peran dari metadata'
);

select is(
  (select is_admin from public.profiles where id = '00000000-0000-0000-0000-0000000000a1'),
  false,
  'is_admin tidak pernah diambil dari metadata'
);

select is(
  (select peran from public.profiles where id = '00000000-0000-0000-0000-0000000000a4'),
  null,
  'akun tanpa peran di metadata mendapat peran kosong'
);

-- ---------------------------------------------------------------------------
-- Sebagai Bu Sri (UMKM)
-- ---------------------------------------------------------------------------

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000a1", "role": "authenticated"}', true);

select lives_ok(
  $$ insert into public.umkm (nama_usaha, lama_usaha, kelurahan, kota)
     values ('Keripik Bu Sri', '1_2_tahun', 'Rungkut Kidul', 'Surabaya') $$,
  'UMKM membuat profil usahanya'
);

select lives_ok(
  $$ insert into public.produk (nama, kategori, harga_jual, harga_setor_standar, masa_simpan_hari)
     values ('Keripik Tempe', 'camilan', 12000, 9600, 60) $$,
  'UMKM menambah produk'
);

select lives_ok(
  $$ insert into public.produk_biaya (produk_id, modal)
     select id, 6500 from public.produk where nama = 'Keripik Tempe'
       and umkm_id = '00000000-0000-0000-0000-0000000000a1' $$,
  'UMKM mengisi modal produknya'
);

select lives_ok(
  $$ insert into public.toko_mandiri (nama) values ('Warung Bu Tini') $$,
  'UMKM mencatat toko mandiri'
);

select throws_ok(
  $$ update public.profiles set is_admin = true
      where id = '00000000-0000-0000-0000-0000000000a1' $$,
  '42501', null,
  'pengguna tidak dapat menjadikan dirinya admin'
);

-- ---------------------------------------------------------------------------
-- Sebagai Dimas (toko)
-- ---------------------------------------------------------------------------

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000a2", "role": "authenticated"}', true);

select throws_ok(
  $$ insert into public.umkm (nama_usaha, lama_usaha, kelurahan, kota)
     values ('Usaha Palsu', 'kurang_1_tahun', 'Gubeng', 'Surabaya') $$,
  '42501', null,
  'akun toko tidak dapat membuat profil UMKM'
);

select lives_ok(
  $$ insert into public.toko (nama, jenis, alamat, kota, lokasi)
     values ('Kedai Kopi Sore Teduh', 'kafe', 'Jl. Contoh No. 1, Gubeng', 'Surabaya',
             'SRID=4326;POINT(112.7508 -7.2756)') $$,
  'toko membuat profil dengan pin lokasi'
);

select is(
  (select count(*)::int from public.produk
   where umkm_id = '00000000-0000-0000-0000-0000000000a1'
     and nama = 'Keripik Tempe'),
  1,
  'toko melihat produk aktif UMKM'
);

select is_empty(
  $$ select 1 from public.produk_biaya $$,
  'toko tidak dapat membaca modal produk UMKM'
);

select is_empty(
  $$ select 1 from public.toko_mandiri $$,
  'toko tidak dapat membaca catatan toko mandiri milik UMKM'
);

select throws_ok(
  $$ update public.toko set lokasi_terverifikasi = true
      where id = '00000000-0000-0000-0000-0000000000a2' $$,
  '42501', null,
  'toko tidak dapat menandai lokasinya sendiri terverifikasi'
);

-- ---------------------------------------------------------------------------
-- Kemitraan Bu Sri dan Dimas (dibuat sebagai postgres karena RPC-nya menyusul)
-- ---------------------------------------------------------------------------

reset role;

insert into public.kemitraan (id, umkm_id, toko_id, status) values
  ('00000000-0000-0000-0000-0000000000c1',
   '00000000-0000-0000-0000-0000000000a1',
   '00000000-0000-0000-0000-0000000000a2',
   'aktif');

select throws_ok(
  $$ insert into public.kontrak (kemitraan_id, versi, jenis_jatuh_tempo, aturan_retur, diusulkan_oleh)
     values ('00000000-0000-0000-0000-0000000000c1', 1, 'h_plus',
             'Kedaluwarsa dikembalikan', '00000000-0000-0000-0000-0000000000a1') $$,
  '23514', null,
  'kontrak H+X wajib mengisi jumlah hari'
);

select lives_ok(
  $$ insert into public.kontrak (kemitraan_id, versi, jenis_jatuh_tempo, jatuh_tempo_hari,
                                 aturan_retur, diusulkan_oleh)
     values ('00000000-0000-0000-0000-0000000000c1', 1, 'h_plus', 7,
             'Kedaluwarsa dikembalikan', '00000000-0000-0000-0000-0000000000a1') $$,
  'kontrak H+7 valid tersimpan'
);

-- Pihak kemitraan
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000a2", "role": "authenticated"}', true);

select is(
  (select count(*)::int from public.kemitraan),
  1,
  'toko melihat kemitraannya'
);

-- Alur v2: chat di aplikasi diganti tombol WhatsApp, jadi pesan baru ditolak untuk siapa pun.
select throws_ok(
  $$ insert into public.pesan (kemitraan_id, isi)
     values ('00000000-0000-0000-0000-0000000000c1', 'Halo Bu Sri, boleh coba 30 bungkus.') $$,
  '42501', null,
  'pihak kemitraan tidak lagi mengirim pesan lewat aplikasi'
);

-- Pihak ketiga
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000a3", "role": "authenticated"}', true);

select is_empty(
  $$ select 1 from public.profiles where id = '00000000-0000-0000-0000-0000000000a1' $$,
  'pengguna lain tidak dapat membaca profil (nomor WA) Bu Sri'
);

select is_empty(
  $$ select 1 from public.kemitraan $$,
  'pihak ketiga tidak melihat kemitraan orang lain'
);

select throws_ok(
  $$ insert into public.pesan (kemitraan_id, isi)
     values ('00000000-0000-0000-0000-0000000000c1', 'Menyusup') $$,
  '42501', null,
  'pihak ketiga tidak dapat mengirim pesan ke kemitraan orang lain'
);

-- ---------------------------------------------------------------------------
-- Pengunjung tanpa login
-- ---------------------------------------------------------------------------

set local role anon;
select set_config('request.jwt.claims', '{"role": "anon"}', true);

select is(
  (select count(*)::int from public.umkm where id = '00000000-0000-0000-0000-0000000000a1'),
  1,
  'pengunjung dapat melihat katalog UMKM'
);

select throws_ok(
  $$ select 1 from public.produk_biaya $$,
  '42501', null,
  'pengunjung tidak punya akses ke tabel modal'
);

-- ---------------------------------------------------------------------------
-- Pilih peran hanya sekali
-- ---------------------------------------------------------------------------

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000a4", "role": "authenticated"}', true);

select lives_ok(
  $$ select public.pilih_peran('toko') $$,
  'akun tanpa peran dapat memilih peran'
);

select throws_ok(
  $$ select public.pilih_peran('umkm') $$,
  'P0001', null,
  'peran tidak dapat diganti setelah dipilih'
);

select * from finish();

rollback;
