-- Tes chat pusat bantuan: pertanyaan per topik dengan status menunggu → dibalas → selesai.
-- Jalankan: npx supabase test db
--   b1 UMKM   b2 toko   ba admin

begin;

create extension if not exists pgtap with schema extensions;

select plan(18);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000030b1', 'bantu1@contoh.test', '{"nama": "Bu Sri", "peran": "umkm"}'),
  ('00000000-0000-0000-0000-0000000030b2', 'bantu2@contoh.test', '{"nama": "Dimas", "peran": "toko"}'),
  ('00000000-0000-0000-0000-0000000030ba', 'bantua@contoh.test', '{"nama": "Admin CS"}');
update public.profiles set is_admin = true where id = '00000000-0000-0000-0000-0000000030ba';

create temp table t30 (id uuid);
grant all on t30 to authenticated;

set local role authenticated;

-- ===== Pengguna memulai pertanyaan =====
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000030b1", "role": "authenticated"}', true);

select throws_ok(
  $$ select public.mulai_percakapan_bantuan('cuaca', 'Halo') $$,
  '22023', 'Pilih topik pertanyaan.',
  'topik di luar daftar ditolak'
);
select throws_ok(
  $$ select public.mulai_percakapan_bantuan('akun', '   ') $$,
  '22023', 'Tulis pesan (paling panjang 2.000 huruf) atau lampirkan foto/video.',
  'pesan kosong tanpa lampiran ditolak'
);
select throws_ok(
  $$ select public.mulai_percakapan_bantuan('akun', '', 'orang-lain/foto.jpg', 'gambar') $$,
  '42501', 'Lampiran bukan milikmu.',
  'lampiran dari folder pengguna lain ditolak'
);
select throws_ok(
  $$ select public.mulai_percakapan_bantuan('akun', '', (select auth.uid())::text || '/tidak-ada.jpg', 'gambar') $$,
  '22023', 'Lampiran tidak ditemukan. Unggah ulang.',
  'lampiran yang belum diunggah ditolak'
);
insert into t30 select public.mulai_percakapan_bantuan('akun', 'Bagaimana cara mendapat label Terverifikasi?');
select is(
  (select status from public.percakapan_bantuan where id = (select id from t30)), 'menunggu',
  'pertanyaan baru berstatus menunggu'
);
select throws_ok(
  $$ insert into public.pesan_bantuan (percakapan_id, pengguna_id, dari_admin, isi)
     values ((select id from t30), '00000000-0000-0000-0000-0000000030b1', true, 'Balasan palsu dari CS') $$,
  '42501', null,
  'pengguna tidak bisa menulis langsung ke tabel, termasuk menyamar sebagai CS'
);
select throws_ok(
  $$ update public.percakapan_bantuan set status = 'selesai' $$,
  '42501', null,
  'pengguna tidak bisa mengubah status langsung'
);
select throws_ok(
  $$ select public.balas_pesan_bantuan((select id from t30), 'halo') $$,
  '42501', 'Hanya admin yang dapat melakukan ini.',
  'pengguna biasa tidak bisa membalas sebagai CS'
);

-- ===== Pengguna lain =====
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000030b2", "role": "authenticated"}', true);
select is(
  (select count(*)::int from public.percakapan_bantuan) + (select count(*)::int from public.pesan_bantuan), 0,
  'pengguna lain tidak bisa membaca percakapan orang lain'
);
select throws_ok(
  $$ select public.kirim_pesan_bantuan((select id from t30), 'Ikut nimbrung') $$,
  'P0002', 'Percakapan tidak ditemukan.',
  'pengguna lain tidak bisa menulis ke percakapan orang lain'
);

-- ===== Admin membalas =====
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000030ba", "role": "authenticated"}', true);
select is(
  (select count(*)::int from public.notifikasi where jenis = 'bantuan_baru'), 1,
  'admin dikabari ada pertanyaan baru'
);
select lives_ok(
  $$ select public.balas_pesan_bantuan((select id from t30),
       'Ajukan lewat Akun, Verifikasi akun dengan foto KTP dan NIK.') $$,
  'admin membalas'
);
select is(
  (select status from public.percakapan_bantuan where id = (select id from t30)), 'dibalas',
  'status menjadi dibalas'
);

-- ===== Pengguna menambah pesan, lalu admin menutup =====
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000030b1", "role": "authenticated"}', true);
select is(
  (select count(*)::int from public.notifikasi where jenis = 'bantuan_dibalas'), 1,
  'pengguna dikabari balasan CS'
);
select public.baca_pesan_bantuan((select id from t30));
select is(
  (select count(*)::int from public.pesan_bantuan where dari_admin and dibaca_pada is null), 0,
  'balasan CS ditandai dibaca saat pengguna membuka percakapan'
);
select public.kirim_pesan_bantuan((select id from t30), 'Terima kasih, sudah saya ajukan.');
select is(
  (select status from public.percakapan_bantuan where id = (select id from t30)), 'menunggu',
  'pesan baru dari pengguna mengembalikan status ke menunggu'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000030ba", "role": "authenticated"}', true);
select public.selesaikan_percakapan_bantuan((select id from t30));

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000030b1", "role": "authenticated"}', true);
select is(
  (select status from public.percakapan_bantuan where id = (select id from t30)), 'selesai',
  'admin menandai selesai'
);
select throws_ok(
  $$ select public.kirim_pesan_bantuan((select id from t30), 'Satu lagi') $$,
  'P0001', 'Percakapan ini sudah selesai. Mulai pertanyaan baru bila masih perlu bantuan.',
  'percakapan selesai tidak bisa dibalas lagi'
);

select * from finish();
rollback;
