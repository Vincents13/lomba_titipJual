-- Tes chat kemitraan: hanya para pihak yang bisa membaca dan mengirim, pengirim tidak bisa
-- dipalsukan, dan pesan baru memberi satu notifikasi tanpa membanjiri.
-- Jalankan: npx supabase test db

begin;

create extension if not exists pgtap with schema extensions;

select plan(12);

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
select is(
  (select array_agg(jenis order by id) from public.notifikasi
    where penerima_id = '00000000-0000-0000-0000-0000000000c2'),
  array['pengajuan_baru'],
  'pesan yang ikut pengajuan tidak menambah notifikasi terpisah'
);
-- Kemitraan dibuat "kemarin" agar pesan berikutnya dianggap percakapan biasa.
update public.kemitraan set dibuat_pada = now() - interval '1 day'
 where id = current_setting('uji.kemitraan')::uuid;
set local role authenticated;

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000c2", "role": "authenticated"}', true);
select lives_ok(
  $$ insert into public.pesan (kemitraan_id, isi)
     values (current_setting('uji.kemitraan')::uuid, 'Boleh, Bu. Antar Senin ya.') $$,
  'toko membalas pesan'
);
select lives_ok(
  $$ insert into public.pesan (kemitraan_id, isi)
     values (current_setting('uji.kemitraan')::uuid, 'Raknya di dekat kasir.') $$,
  'toko mengirim pesan kedua'
);

select throws_ok(
  $$ insert into public.pesan (kemitraan_id, pengirim_id, isi)
     values (current_setting('uji.kemitraan')::uuid, '00000000-0000-0000-0000-0000000000c1', 'Palsu') $$,
  '42501', null,
  'pengirim tidak bisa dipalsukan'
);

select throws_ok(
  $$ insert into public.pesan (kemitraan_id, isi) values (current_setting('uji.kemitraan')::uuid, '') $$,
  '23514', null,
  'pesan kosong ditolak'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000c1", "role": "authenticated"}', true);

select results_eq(
  $$ select jenis, judul, isi from public.notifikasi order by id $$,
  $$ values ('pesan_baru'::text, 'Pesan baru dari Kedai Dimas'::text, 'Boleh, Bu. Antar Senin ya.'::text) $$,
  'UMKM mendapat satu notifikasi untuk dua pesan yang belum dibaca'
);

select is(
  (select count(*)::int from public.pesan where kemitraan_id = current_setting('uji.kemitraan')::uuid),
  3,
  'UMKM membaca seluruh percakapan'
);

update public.notifikasi set dibaca_pada = now();
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000c2", "role": "authenticated"}', true);
insert into public.pesan (kemitraan_id, isi) values (current_setting('uji.kemitraan')::uuid, 'Sudah dibaca?');
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000c1", "role": "authenticated"}', true);

select is(
  (select count(*)::int from public.notifikasi where dibaca_pada is null),
  1,
  'setelah notifikasi dibaca, pesan berikutnya memberi notifikasi baru'
);

-- Notifikasi lain yang belum dibaca (misalnya usulan kontrak) tidak menahan notifikasi pesan.
update public.notifikasi set dibaca_pada = now();
reset role;
insert into public.notifikasi (penerima_id, jenis, judul, tautan)
values ('00000000-0000-0000-0000-0000000000c1', 'usulan_kontrak', 'Ada usulan perubahan kontrak',
        '/umkm/kemitraan/' || current_setting('uji.kemitraan'));
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000c2", "role": "authenticated"}', true);
insert into public.pesan (kemitraan_id, isi) values (current_setting('uji.kemitraan')::uuid, 'Halo lagi');
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000c1", "role": "authenticated"}', true);

select is(
  (select count(*)::int from public.notifikasi where dibaca_pada is null and jenis = 'pesan_baru'),
  1,
  'notifikasi usulan kontrak yang belum dibaca tidak menahan notifikasi pesan'
);

-- Pihak luar.
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000c3", "role": "authenticated"}', true);

select is(
  (select count(*)::int from public.pesan where kemitraan_id = current_setting('uji.kemitraan')::uuid),
  0,
  'UMKM lain tidak bisa membaca percakapan'
);

select throws_ok(
  $$ insert into public.pesan (kemitraan_id, isi)
     values (current_setting('uji.kemitraan')::uuid, 'Ikut nimbrung') $$,
  '42501', null,
  'UMKM lain tidak bisa mengirim pesan'
);

-- Toko mandiri tidak punya akun, jadi tidak ada chat.
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000c1", "role": "authenticated"}', true);
select set_config('uji.mandiri', public.catat_toko_mandiri('Warung Bu Tini',
  jsonb_build_array(jsonb_build_object(
    'produk_id', (select id from public.produk where umkm_id = '00000000-0000-0000-0000-0000000000c1'),
    'harga_jual', 12000, 'harga_setor', 9600)),
  'saat_kunjungan')::text, true);

select throws_ok(
  $$ insert into public.pesan (kemitraan_id, isi) values (current_setting('uji.mandiri')::uuid, 'Halo') $$,
  '42501', null,
  'kemitraan toko mandiri tidak punya chat'
);

select * from finish();

rollback;
