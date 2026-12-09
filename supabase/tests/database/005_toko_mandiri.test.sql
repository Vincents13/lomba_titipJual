-- Tes toko mandiri dan kesepakatan catatan: dicatat UMKM, langsung aktif dan berlaku,
-- perubahan langsung berlaku tanpa persetujuan toko, dan hanya terlihat oleh pembuatnya.
-- Jalankan: npx supabase test db

begin;

create extension if not exists pgtap with schema extensions;

select plan(15);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000e1', 'sri5@contoh.test', '{"nama": "Bu Sri", "peran": "umkm"}'),
  ('00000000-0000-0000-0000-0000000000e2', 'rina5@contoh.test', '{"nama": "Rina", "peran": "umkm"}'),
  ('00000000-0000-0000-0000-0000000000e3', 'dimas5@contoh.test', '{"nama": "Dimas", "peran": "toko"}');

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000e1", "role": "authenticated"}', true);
select public.simpan_profil_umkm('Dapur Bu Sri', 'lebih_2_tahun', 'kurang_5_juta', 'Rungkut Kidul', 'Surabaya',
  -7.31, 112.78);
select public.buat_produk('Keripik Tempe', 'camilan', 12000, 9600, 60);

-- Toko belum mengisi profil UMKM tidak bisa mencatat.
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000e3", "role": "authenticated"}', true);
select throws_ok(
  $$ select public.catat_toko_mandiri('Warung Bu Tini', '[]'::jsonb, 'saat_kunjungan') $$,
  '42501', null,
  'akun toko tidak bisa mencatat toko mandiri'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000e1", "role": "authenticated"}', true);
select set_config('uji.produk',
  (select id::text from public.produk where umkm_id = '00000000-0000-0000-0000-0000000000e1'), true);

select throws_ok(
  $$ select public.catat_toko_mandiri('W', jsonb_build_array(jsonb_build_object(
       'produk_id', current_setting('uji.produk'), 'harga_jual', 12000, 'harga_setor', 9600)),
       'saat_kunjungan') $$,
  '22023', 'Nama toko 2 sampai 80 huruf.',
  'nama toko terlalu pendek ditolak'
);

select throws_ok(
  $$ select public.catat_toko_mandiri('Warung Bu Tini', jsonb_build_array(jsonb_build_object(
       'produk_id', current_setting('uji.produk'), 'harga_jual', 12000, 'harga_setor', 13000)),
       'saat_kunjungan') $$,
  '22023', 'Harga setor tidak boleh lebih besar dari harga jual.',
  'harga kesepakatan diperiksa sama seperti kontrak'
);

select is(
  (select count(*)::int from public.toko_mandiri where umkm_id = '00000000-0000-0000-0000-0000000000e1'),
  0,
  'pencatatan yang gagal tidak meninggalkan toko mandiri'
);

select lives_ok(
  $$ select set_config('uji.kemitraan', public.catat_toko_mandiri(
       'Warung Bu Tini', jsonb_build_array(jsonb_build_object(
         'produk_id', current_setting('uji.produk'), 'harga_jual', 12000, 'harga_setor', 9500)),
       'h_plus', 7, null, null, 'Antar Senin dan Kamis.',
       'Bu Tini', '6281234567890', 'Jl. Kendangsari 3', -7.32, 112.75, 'Dekat SD')::text, true) $$,
  'UMKM mencatat toko mandiri beserta kesepakatan versi 1'
);

select results_eq(
  $$ select k.status::text, k.toko_id is null, t.nama, t.lokasi is not null
       from public.kemitraan k join public.toko_mandiri t on t.id = k.toko_mandiri_id
      where k.id = current_setting('uji.kemitraan')::uuid $$,
  $$ values ('aktif', true, 'Warung Bu Tini'::text, true) $$,
  'kemitraan toko mandiri langsung aktif, dengan pin'
);

select results_eq(
  $$ select b.versi, i.harga_setor, b.aturan_retur
       from public.kontrak_berlaku(current_setting('uji.kemitraan')::uuid) b
       join public.kontrak_item i on i.kontrak_id = b.id $$,
  $$ values (1, 9500, 'Barang rusak atau kedaluwarsa dikembalikan ke UMKM dan tidak ditagih.'::text) $$,
  'versi 1 langsung berlaku dan aturan retur memakai bawaan'
);

select lives_ok(
  $$ select public.usulkan_perubahan_kontrak(current_setting('uji.kemitraan')::uuid,
       jsonb_build_array(jsonb_build_object(
         'produk_id', current_setting('uji.produk'), 'harga_jual', 12000, 'harga_setor', 9800)),
       'saat_kunjungan', null, null, 'Barang rusak tidak ditagih.') $$,
  'UMKM mengubah kesepakatan'
);

select results_eq(
  $$ select b.versi, i.harga_setor
       from public.kontrak_berlaku(current_setting('uji.kemitraan')::uuid) b
       join public.kontrak_item i on i.kontrak_id = b.id $$,
  $$ values (2, 9800) $$,
  'perubahan langsung berlaku tanpa persetujuan toko'
);

select results_eq(
  $$ select status_versi from public.kontrak_dengan_status
      where kemitraan_id = current_setting('uji.kemitraan')::uuid order by versi $$,
  $$ values ('disetujui'::text), ('disetujui'::text) $$,
  'riwayat menyimpan kedua versi; yang berlaku adalah versi tertinggi (tes sebelumnya)'
);

select lives_ok(
  $$ select public.ubah_toko_mandiri(
       (select toko_mandiri_id from public.kemitraan where id = current_setting('uji.kemitraan')::uuid),
       'Warung Bu Tini Kendangsari', 'Bu Tini', '6281234567890', 'Jl. Kendangsari 3') $$,
  'UMKM mengubah data toko mandiri'
);

select results_eq(
  $$ select t.nama, t.lokasi is not null from public.toko_mandiri t
       join public.kemitraan k on k.toko_mandiri_id = t.id
      where k.id = current_setting('uji.kemitraan')::uuid $$,
  $$ values ('Warung Bu Tini Kendangsari'::text, true) $$,
  'pin lama tetap ada saat lokasi tidak ditandai ulang'
);

-- UMKM lain tidak melihat dan tidak bisa mengubah.
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000e2", "role": "authenticated"}', true);

select is(
  (select count(*)::int from public.kemitraan where id = current_setting('uji.kemitraan')::uuid),
  0,
  'UMKM lain tidak melihat kesepakatan toko mandiri'
);

select throws_ok(
  $$ select public.ubah_toko_mandiri(
       (select toko_mandiri_id from public.kemitraan where id = current_setting('uji.kemitraan')::uuid),
       'Diambil alih') $$,
  '42501', null,
  'UMKM lain tidak bisa mengubah data toko mandiri'
);

select throws_ok(
  $$ select public.usulkan_perubahan_kontrak(current_setting('uji.kemitraan')::uuid,
       jsonb_build_array(jsonb_build_object(
         'produk_id', current_setting('uji.produk'), 'harga_jual', 12000, 'harga_setor', 1000)),
       'saat_kunjungan') $$,
  '42501', null,
  'UMKM lain tidak bisa mengubah kesepakatan walaupun tahu id-nya'
);

select * from finish();

rollback;
