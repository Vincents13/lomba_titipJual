-- Tes pembantu nota: nomor nota global (NT-0001 …) dan larangan hitung sisa selama nota
-- sebelumnya masih menunggu konfirmasi atau disanggah.
-- Jalankan: npx supabase test db
-- Data dibatalkan di akhir (rollback). Catatan: nextval/setval pada sequence tidak ikut
-- dibatalkan, jadi posisi sequence disimpan dulu lalu dikembalikan setelah tes nomor.

begin;

create extension if not exists pgtap with schema extensions;

select plan(18);

-- ---------------------------------------------------------------------------
-- Nomor nota
-- ---------------------------------------------------------------------------

select set_config('uji.seq_last', last_value::text, true),
       set_config('uji.seq_called', is_called::text, true)
  from privat.nota_nomor_seq;

select setval('privat.nota_nomor_seq', 41, true);

select is(privat.nomor_nota_berikutnya(), 'NT-0042', 'nomor pertama: NT- diikuti 4 digit');
select is(privat.nomor_nota_berikutnya(), 'NT-0043', 'nomor kedua berurutan dan berbeda dari yang pertama');

select setval('privat.nota_nomor_seq', 9998, true);

select is(privat.nomor_nota_berikutnya(), 'NT-9999', 'nomor 4 digit terakhir');
select is(privat.nomor_nota_berikutnya(), 'NT-10000', 'setelah 9999 menjadi 5 digit tanpa terpotong');

select setval('privat.nota_nomor_seq', 99999, true);

select is(privat.nomor_nota_berikutnya(), 'NT-100000', '6 digit juga tidak terpotong');

-- Kembalikan posisi sequence agar nomor nota di database lokal tidak ikut melompat.
select setval('privat.nota_nomor_seq',
  current_setting('uji.seq_last')::bigint, current_setting('uji.seq_called')::boolean);

select results_eq(
  $$ select last_value::text, is_called::text from privat.nota_nomor_seq $$,
  $$ values (current_setting('uji.seq_last'), current_setting('uji.seq_called')) $$,
  'persiapan: posisi sequence dikembalikan seperti sebelum tes'
);

-- ---------------------------------------------------------------------------
-- Hak menjalankan
-- ---------------------------------------------------------------------------

set local role authenticated;

select throws_ok(
  $$ select privat.nomor_nota_berikutnya() $$,
  '42501', null,
  'authenticated tidak bisa mengambil nomor nota'
);

select throws_ok(
  $$ select privat.pastikan_tidak_ada_nota_terbuka(gen_random_uuid()) $$,
  '42501', null,
  'authenticated tidak bisa memanggil pastikan_tidak_ada_nota_terbuka'
);

reset role;
set local role anon;

select throws_ok(
  $$ select privat.nomor_nota_berikutnya() $$,
  '42501', null,
  'anon tidak bisa mengambil nomor nota'
);

select throws_ok(
  $$ select privat.pastikan_tidak_ada_nota_terbuka(gen_random_uuid()) $$,
  '42501', null,
  'anon tidak bisa memanggil pastikan_tidak_ada_nota_terbuka'
);

reset role;

-- ---------------------------------------------------------------------------
-- Persiapan: Bu Sri dengan dua toko mandiri (kemitraan A dan B), masing-masing aktif
-- dengan kesepakatan versi 1.
-- ---------------------------------------------------------------------------

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000002101', 'sri21@contoh.test', '{"nama": "Bu Sri", "peran": "umkm"}');

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002101", "role": "authenticated"}', true);
select public.simpan_profil_umkm('Dapur Bu Sri', '1_2_tahun', '5_25_juta', 'Rungkut', 'Surabaya');
select public.buat_produk('Keripik Tempe', 'camilan', 12000, 9600, 60, 6500);

-- Parameter: nama, item, jenis jatuh tempo, hari, tanggal, aturan retur, catatan, nama pemilik,
-- no WA, alamat, lat, lng, catatan toko.
select set_config('uji.km_a', public.catat_toko_mandiri('Warung Bu Tini',
  (select jsonb_agg(jsonb_build_object('produk_id', id, 'harga_jual', 12000, 'harga_setor', 9600))
     from public.produk where umkm_id = '00000000-0000-0000-0000-000000002101'),
  'saat_kunjungan', null, null, 'Barang rusak dikembalikan saat kunjungan.', null,
  'Bu Tini', '6281234567890', 'Jl. Kendangsari 3', null, null, null)::text, true);
select set_config('uji.km_b', public.catat_toko_mandiri('Warung Pak Budi',
  (select jsonb_agg(jsonb_build_object('produk_id', id, 'harga_jual', 12000, 'harga_setor', 9600))
     from public.produk where umkm_id = '00000000-0000-0000-0000-000000002101'),
  'saat_kunjungan', null, null, 'Barang rusak dikembalikan saat kunjungan.', null,
  'Pak Budi', '6281234567891', 'Jl. Kendangsari 5', null, null, null)::text, true);

-- Nota ditulis langsung sebagai admin (RPC hitung sisa ada di P3b).
reset role;

-- ---------------------------------------------------------------------------
-- Larangan hitung sisa berurutan
-- ---------------------------------------------------------------------------

select lives_ok(
  $$ select privat.pastikan_tidak_ada_nota_terbuka(current_setting('uji.km_a')::uuid) $$,
  'tanpa nota, hitung sisa boleh'
);

insert into public.nota (nomor, kemitraan_id, kontrak_id, status, dibuat_oleh, id_permintaan)
select 'NT-T021A', k.id, kt.id, 'menunggu_konfirmasi', k.umkm_id, gen_random_uuid()
  from public.kemitraan k join public.kontrak kt on kt.kemitraan_id = k.id and kt.versi = 1
 where k.id = current_setting('uji.km_a')::uuid;

select throws_ok(
  $$ select privat.pastikan_tidak_ada_nota_terbuka(current_setting('uji.km_a')::uuid) $$,
  'P0001', 'Nota NT-T021A masih menunggu konfirmasi toko. Selesaikan dulu sebelum menghitung sisa lagi.',
  'nota menunggu konfirmasi menghalangi, pesan menyebut nomornya'
);

select lives_ok(
  $$ select privat.pastikan_tidak_ada_nota_terbuka(current_setting('uji.km_b')::uuid) $$,
  'nota terbuka di kemitraan lain tidak menghalangi kemitraan ini'
);

update public.nota set status = 'disanggah' where nomor = 'NT-T021A';

select throws_ok(
  $$ select privat.pastikan_tidak_ada_nota_terbuka(current_setting('uji.km_a')::uuid) $$,
  'P0001', 'Nota NT-T021A sedang disanggah toko. Revisi atau selesaikan dulu sebelum menghitung sisa lagi.',
  'nota disanggah menghalangi, pesan menyebut nomornya'
);

update public.nota set status = 'belum_dibayar' where nomor = 'NT-T021A';
select lives_ok(
  $$ select privat.pastikan_tidak_ada_nota_terbuka(current_setting('uji.km_a')::uuid) $$,
  'nota belum dibayar tidak menghalangi'
);

update public.nota set status = 'dibayar_menurut_toko' where nomor = 'NT-T021A';
select lives_ok(
  $$ select privat.pastikan_tidak_ada_nota_terbuka(current_setting('uji.km_a')::uuid) $$,
  'nota dibayar menurut toko tidak menghalangi'
);

update public.nota set status = 'bermasalah' where nomor = 'NT-T021A';
select lives_ok(
  $$ select privat.pastikan_tidak_ada_nota_terbuka(current_setting('uji.km_a')::uuid) $$,
  'nota pembayaran bermasalah tidak menghalangi'
);

update public.nota set status = 'lunas', lunas_pada = now() where nomor = 'NT-T021A';
select lives_ok(
  $$ select privat.pastikan_tidak_ada_nota_terbuka(current_setting('uji.km_a')::uuid) $$,
  'nota lunas tidak menghalangi'
);

select * from finish();
rollback;
