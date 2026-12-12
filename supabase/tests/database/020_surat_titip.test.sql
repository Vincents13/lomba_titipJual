-- Tes surat titip: harga terkunci dari kontrak yang berlaku, hak akses UMKM/toko/akun ketiga,
-- validasi isian, idempotensi, dan status lokasi kunjungan.
-- Jalankan: npx supabase test db
-- Semua perubahan dibatalkan di akhir (rollback).

begin;

create extension if not exists pgtap with schema extensions;

select plan(42);

-- Bu Sri (UMKM), Dimas (toko mitra), Rina (UMKM lain, akun ketiga),
-- Toko Tolak (menolak pengajuan), Toko Tunggu (pengajuan belum dijawab).
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000002001', 'sri20@contoh.test', '{"nama": "Bu Sri", "peran": "umkm"}'),
  ('00000000-0000-0000-0000-000000002002', 'dimas20@contoh.test', '{"nama": "Dimas", "peran": "toko"}'),
  ('00000000-0000-0000-0000-000000002003', 'rina20@contoh.test', '{"nama": "Rina", "peran": "umkm"}'),
  ('00000000-0000-0000-0000-000000002004', 'tolak20@contoh.test', '{"nama": "Pak Tolak", "peran": "toko"}'),
  ('00000000-0000-0000-0000-000000002005', 'tunggu20@contoh.test', '{"nama": "Bu Tunggu", "peran": "toko"}');

-- Titik kunjungan sejauh 150, 200, dan 250 m ke utara dari pin Kedai Dimas (-7.27, 112.75),
-- dihitung dengan elipsoid yang sama dengan ST_Distance.
select set_config('uji.lat' || m, extensions.st_y(extensions.st_project(
         extensions.st_setsrid(extensions.st_makepoint(112.75, -7.27), 4326)::extensions.geography,
         m, 0)::extensions.geometry)::text, true)
  from (values (150), (200), (250)) as j(m);

-- Hari ini menurut WIB, sama dengan privat.hari_ini_wib().
select set_config('uji.hari_ini', ((now() at time zone 'Asia/Jakarta')::date)::text, true);

set local role authenticated;

-- Profil, produk, dan kemitraan ------------------------------------------------

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002003", "role": "authenticated"}', true);
select public.simpan_profil_umkm('Dapur Rina', 'kurang_1_tahun', 'kurang_5_juta', 'Gubeng', 'Surabaya');

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002002", "role": "authenticated"}', true);
select public.simpan_profil_toko('Kedai Dimas', 'kafe', 'Jl. Gubeng 12', 'Gubeng', 'Surabaya',
  '{camilan}', -7.27, 112.75);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002004", "role": "authenticated"}', true);
select public.simpan_profil_toko('Toko Tolak', 'warung', 'Jl. Tolak 1', 'Gubeng', 'Surabaya',
  '{camilan}', -7.28, 112.76);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002005", "role": "authenticated"}', true);
select public.simpan_profil_toko('Toko Tunggu', 'warung', 'Jl. Tunggu 2', 'Gubeng', 'Surabaya',
  '{camilan}', -7.29, 112.77);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002001", "role": "authenticated"}', true);
select public.simpan_profil_umkm('Dapur Bu Sri', '1_2_tahun', '5_25_juta', 'Rungkut', 'Surabaya');
select public.buat_produk('Keripik Tempe', 'camilan', 12000, 9600, 60, 6500);
select public.buat_produk('Rempeyek Kacang', 'camilan', 10000, 8000, 30, 5200);
select set_config('uji.keripik', (select id::text from public.produk
  where umkm_id = '00000000-0000-0000-0000-000000002001' and nama = 'Keripik Tempe'), true);
select set_config('uji.rempeyek', (select id::text from public.produk
  where umkm_id = '00000000-0000-0000-0000-000000002001' and nama = 'Rempeyek Kacang'), true);

-- Kontrak hanya berisi Keripik Tempe 12.000/9.600.
select set_config('uji.harga_v1', jsonb_build_array(jsonb_build_object(
  'produk_id', current_setting('uji.keripik'), 'harga_jual', 12000, 'harga_setor', 9600))::text, true);

-- Parameter: toko, item, jenis jatuh tempo, hari, tanggal, aturan retur, catatan, pesan.
select set_config('uji.km', public.ajukan_kemitraan('00000000-0000-0000-0000-000000002002',
  current_setting('uji.harga_v1')::jsonb, 'h_plus', 7, null,
  'Barang rusak atau kedaluwarsa dikembalikan saat kunjungan.', null, null)::text, true);
select set_config('uji.km_tolak', public.ajukan_kemitraan('00000000-0000-0000-0000-000000002004',
  current_setting('uji.harga_v1')::jsonb, 'h_plus', 7, null,
  'Barang rusak atau kedaluwarsa dikembalikan saat kunjungan.', null, null)::text, true);
select set_config('uji.km_tunggu', public.ajukan_kemitraan('00000000-0000-0000-0000-000000002005',
  current_setting('uji.harga_v1')::jsonb, 'h_plus', 7, null,
  'Barang rusak atau kedaluwarsa dikembalikan saat kunjungan.', null, null)::text, true);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002002", "role": "authenticated"}', true);
select public.setujui_kontrak((select id from public.kontrak
  where kemitraan_id = current_setting('uji.km')::uuid and versi = 1));

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002004", "role": "authenticated"}', true);
select public.tolak_kontrak((select id from public.kontrak
  where kemitraan_id = current_setting('uji.km_tolak')::uuid and versi = 1), 'Rak penuh.');

-- Bu Sri mengusulkan v2 setor 10.000, belum disetujui Dimas. Lalu mencatat toko mandiri tanpa pin.
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002001", "role": "authenticated"}', true);
select public.usulkan_perubahan_kontrak(current_setting('uji.km')::uuid,
  jsonb_build_array(jsonb_build_object(
    'produk_id', current_setting('uji.keripik'), 'harga_jual', 12000, 'harga_setor', 10000)),
  'h_plus', 7, null, 'Barang rusak atau kedaluwarsa dikembalikan saat kunjungan.', null);
-- Parameter: nama, item, jenis jatuh tempo, hari, tanggal, aturan retur, catatan, nama pemilik,
-- no WA, alamat, lat, lng (kosong = tanpa pin), catatan toko.
select set_config('uji.km_mandiri', public.catat_toko_mandiri('Warung Bu Tini',
  jsonb_build_array(jsonb_build_object(
    'produk_id', current_setting('uji.keripik'), 'harga_jual', 12000, 'harga_setor', 9500)),
  'saat_kunjungan', null, null, 'Barang rusak dikembalikan saat kunjungan.', null,
  'Bu Tini', '6281234567890', 'Jl. Kendangsari 3', null, null, null)::text, true);

-- Isian barang yang sah: 30 Keripik Tempe, kedaluwarsa 30 hari lagi.
select set_config('uji.item', jsonb_build_array(jsonb_build_object(
  'produk_id', current_setting('uji.keripik'), 'jumlah', 30,
  'kedaluwarsa', (current_setting('uji.hari_ini')::date + 30)::text))::text, true);
select set_config('uji.permintaan', gen_random_uuid()::text, true);

-- ---------------------------------------------------------------------------
-- Berhasil dan harga terkunci
-- ---------------------------------------------------------------------------

select is(
  (select status::text from public.kemitraan where id = current_setting('uji.km')::uuid),
  'aktif',
  'persiapan: kemitraan dengan Kedai Dimas aktif dan usulan v2 masih menunggu'
);

select lives_ok(
  $$ select set_config('uji.surat', public.buat_surat_titip(
       current_setting('uji.km')::uuid, current_setting('uji.item')::jsonb,
       null, null, null, '  Rak dekat kasir.  ', current_setting('uji.permintaan')::uuid)::text, true) $$,
  'UMKM membuat surat titip untuk kemitraan aktif tanpa lokasi GPS'
);

select results_eq(
  $$ select i.produk_id::text, i.jumlah, i.sisa, i.kedaluwarsa, i.harga_jual, i.harga_setor
       from public.surat_titip_item i where i.surat_titip_id = current_setting('uji.surat')::uuid $$,
  $$ values (current_setting('uji.keripik'), 30, 30, current_setting('uji.hari_ini')::date + 30, 12000, 9600) $$,
  'item menyalin harga 12.000/9.600 dari kontrak berlaku, sisa = jumlah'
);

select results_eq(
  $$ select k.versi, s.dibuat_oleh::text, s.catatan, s.lokasi is null, s.akurasi_m is null,
            s.status_lokasi::text
       from public.surat_titip s join public.kontrak k on k.id = s.kontrak_id
      where s.id = current_setting('uji.surat')::uuid $$,
  $$ values (1, '00000000-0000-0000-0000-000000002001'::text, 'Rak dekat kasir.'::text, true, true,
             'tidak_tersedia'::text) $$,
  'usulan v2 yang belum disetujui tidak dipakai; lokasi kosong tetap tersimpan sebagai tidak tersedia'
);

-- Idempoten --------------------------------------------------------------------

select is(
  public.buat_surat_titip(
    current_setting('uji.km')::uuid, current_setting('uji.item')::jsonb,
    null, null, null, null, current_setting('uji.permintaan')::uuid)::text,
  current_setting('uji.surat'),
  'id_permintaan yang sama mengembalikan surat titip lama'
);

select is(
  (select count(*)::int from public.surat_titip where kemitraan_id = current_setting('uji.km')::uuid),
  1,
  'pengiriman ulang tidak membuat surat titip baru'
);

select throws_ok(
  $$ select public.buat_surat_titip(
       current_setting('uji.km_mandiri')::uuid, current_setting('uji.item')::jsonb,
       null, null, null, null, current_setting('uji.permintaan')::uuid) $$,
  '23505', 'Kode permintaan sudah dipakai. Muat ulang halaman.',
  'id_permintaan yang sama untuk kemitraan lain ditolak'
);

-- ---------------------------------------------------------------------------
-- Hak akses
-- ---------------------------------------------------------------------------

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002002", "role": "authenticated"}', true);

select throws_ok(
  $$ select public.buat_surat_titip(
       current_setting('uji.km')::uuid, current_setting('uji.item')::jsonb,
       null, null, null, null, gen_random_uuid()) $$,
  '42501', 'Hanya akun UMKM yang dapat membuat surat titip.',
  'toko mitra tidak bisa membuat surat titip'
);

select is(
  (select count(*)::int from public.surat_titip_item i
     join public.surat_titip s on s.id = i.surat_titip_id
    where s.kemitraan_id = current_setting('uji.km')::uuid),
  1,
  'toko mitra dapat membaca item surat titip di raknya'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002003", "role": "authenticated"}', true);

select throws_ok(
  $$ select public.buat_surat_titip(
       current_setting('uji.km')::uuid, current_setting('uji.item')::jsonb,
       null, null, null, null, gen_random_uuid()) $$,
  '42501', 'Kemitraan tidak ditemukan.',
  'akun ketiga tidak bisa membuat surat titip untuk kemitraan orang lain'
);

select throws_ok(
  $$ select public.buat_surat_titip(
       current_setting('uji.km')::uuid, current_setting('uji.item')::jsonb,
       null, null, null, null, current_setting('uji.permintaan')::uuid) $$,
  '23505', 'Kode permintaan sudah dipakai. Muat ulang halaman.',
  'id_permintaan milik orang lain ditolak tanpa membocorkan surat titipnya'
);

select is(
  (select count(*)::int from public.surat_titip),
  0,
  'akun ketiga tidak dapat membaca surat titip'
);

select is(
  (select count(*)::int from public.surat_titip_item),
  0,
  'akun ketiga tidak dapat membaca item surat titip'
);

select throws_ok(
  $$ select privat.status_lokasi_kunjungan(null, null, null) $$,
  '42501', null,
  'privat.status_lokasi_kunjungan tidak bisa dipanggil pengguna'
);

reset role;
set local role anon;
select throws_ok(
  $$ select public.buat_surat_titip(
       current_setting('uji.km')::uuid, current_setting('uji.item')::jsonb,
       null, null, null, null, gen_random_uuid()) $$,
  '42501', null,
  'pengunjung tanpa login tidak bisa memanggil buat_surat_titip'
);
reset role;
set local role authenticated;

-- ---------------------------------------------------------------------------
-- Status kemitraan dan isian
-- ---------------------------------------------------------------------------

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002001", "role": "authenticated"}', true);

select throws_ok(
  $$ select public.buat_surat_titip(
       current_setting('uji.km_tunggu')::uuid, current_setting('uji.item')::jsonb,
       null, null, null, null, gen_random_uuid()) $$,
  'P0001', 'Surat titip hanya bisa dibuat untuk kemitraan yang aktif.',
  'kemitraan yang masih diajukan ditolak'
);

select throws_ok(
  $$ select public.buat_surat_titip(
       current_setting('uji.km_tolak')::uuid, current_setting('uji.item')::jsonb,
       null, null, null, null, gen_random_uuid()) $$,
  'P0001', 'Surat titip hanya bisa dibuat untuk kemitraan yang aktif.',
  'kemitraan yang ditolak ditolak'
);

select throws_ok(
  $$ select public.buat_surat_titip(
       current_setting('uji.km')::uuid,
       jsonb_build_array(jsonb_build_object('produk_id', current_setting('uji.rempeyek'), 'jumlah', 10,
         'kedaluwarsa', (current_setting('uji.hari_ini')::date + 10)::text)),
       null, null, null, null, gen_random_uuid()) $$,
  '22023', 'Ada produk yang tidak termasuk kesepakatan yang berlaku.',
  'produk di luar kontrak ditolak'
);

select throws_ok(
  $$ select public.buat_surat_titip(
       current_setting('uji.km')::uuid,
       jsonb_build_array(jsonb_build_object('produk_id', current_setting('uji.keripik'), 'jumlah', 0,
         'kedaluwarsa', (current_setting('uji.hari_ini')::date + 10)::text)),
       null, null, null, null, gen_random_uuid()) $$,
  '22023', 'Jumlah setiap barang harus bilangan bulat antara 1 dan 100.000.',
  'jumlah 0 ditolak'
);

select throws_ok(
  $$ select public.buat_surat_titip(
       current_setting('uji.km')::uuid,
       jsonb_build_array(jsonb_build_object('produk_id', current_setting('uji.keripik'), 'jumlah', 2.5,
         'kedaluwarsa', (current_setting('uji.hari_ini')::date + 10)::text)),
       null, null, null, null, gen_random_uuid()) $$,
  '22023', 'Jumlah setiap barang harus bilangan bulat antara 1 dan 100.000.',
  'jumlah pecahan ditolak'
);

select throws_ok(
  $$ select public.buat_surat_titip(
       current_setting('uji.km')::uuid,
       current_setting('uji.item')::jsonb || current_setting('uji.item')::jsonb,
       null, null, null, null, gen_random_uuid()) $$,
  '22023', 'Ada produk yang tercantum lebih dari sekali.',
  'produk dobel dalam satu surat titip ditolak'
);

select throws_ok(
  $$ select public.buat_surat_titip(
       current_setting('uji.km')::uuid, '[]'::jsonb,
       null, null, null, null, gen_random_uuid()) $$,
  '22023', 'Isi minimal satu barang yang diantar.',
  'daftar barang kosong ditolak'
);

select throws_ok(
  $$ select public.buat_surat_titip(
       current_setting('uji.km')::uuid,
       jsonb_build_array(jsonb_build_object('produk_id', current_setting('uji.keripik'), 'jumlah', 5,
         'kedaluwarsa', (current_setting('uji.hari_ini')::date - 1)::text)),
       null, null, null, null, gen_random_uuid()) $$,
  '22023', 'Tanggal kedaluwarsa tidak boleh sebelum hari ini.',
  'kedaluwarsa kemarin ditolak'
);

select throws_ok(
  $$ select public.buat_surat_titip(
       current_setting('uji.km')::uuid,
       jsonb_build_array(jsonb_build_object('produk_id', 'bukan-uuid', 'jumlah', 'banyak',
         'kedaluwarsa', 'besok')),
       null, null, null, null, gen_random_uuid()) $$,
  '22023', 'Isian barang tidak valid. Periksa produk, jumlah, dan tanggal kedaluwarsa.',
  'isian yang tidak bisa dibaca ditolak dengan pesan berbahasa Indonesia'
);

select throws_ok(
  $$ select public.buat_surat_titip(
       current_setting('uji.km')::uuid, current_setting('uji.item')::jsonb,
       -7.27, null, 20, null, gen_random_uuid()) $$,
  '22023', 'Koordinat lokasi tidak valid.',
  'lintang tanpa bujur ditolak'
);

select lives_ok(
  $$ select public.buat_surat_titip(
       current_setting('uji.km')::uuid,
       jsonb_build_array(jsonb_build_object('produk_id', current_setting('uji.keripik'), 'jumlah', 5,
         'kedaluwarsa', current_setting('uji.hari_ini'))),
       null, null, null, null, gen_random_uuid()) $$,
  'kedaluwarsa hari ini masih diterima'
);

select is(
  (select count(*)::int from public.surat_titip where kemitraan_id = current_setting('uji.km')::uuid),
  2,
  'permintaan yang gagal tidak meninggalkan surat titip'
);

-- Produk nonaktif (keputusan 11 Des): Bu Sri menonaktifkan Keripik Tempe yang masih ada di
-- kontrak, lalu mengaktifkannya lagi untuk tes berikutnya.
update public.produk set aktif = false where id = current_setting('uji.keripik')::uuid;

select throws_ok(
  $$ select public.buat_surat_titip(
       current_setting('uji.km')::uuid, current_setting('uji.item')::jsonb,
       null, null, null, null, gen_random_uuid()) $$,
  '22023', 'Keripik Tempe sedang nonaktif. Aktifkan lagi di Produk saya untuk mengantarnya.',
  'produk nonaktif yang masih tercantum di kontrak ditolak'
);

select is(
  (select count(*)::int from public.surat_titip where kemitraan_id = current_setting('uji.km')::uuid),
  2,
  'penolakan produk nonaktif tidak meninggalkan surat titip'
);

select is(
  (select count(*)::int from public.surat_titip_item i join public.surat_titip s on s.id = i.surat_titip_id
    where s.kemitraan_id = current_setting('uji.km')::uuid),
  2,
  'penolakan produk nonaktif tidak meninggalkan item surat titip'
);

update public.produk set aktif = true where id = current_setting('uji.keripik')::uuid;

-- ---------------------------------------------------------------------------
-- Status lokasi kunjungan (pin Kedai Dimas, radius 200 m, akurasi maksimal 100 m)
-- ---------------------------------------------------------------------------

select set_config('uji.s150', public.buat_surat_titip(current_setting('uji.km')::uuid,
  current_setting('uji.item')::jsonb, current_setting('uji.lat150')::float8, 112.75, 50, null,
  gen_random_uuid())::text, true);
select set_config('uji.s200', public.buat_surat_titip(current_setting('uji.km')::uuid,
  current_setting('uji.item')::jsonb, current_setting('uji.lat200')::float8, 112.75, 50, null,
  gen_random_uuid())::text, true);
select set_config('uji.s250', public.buat_surat_titip(current_setting('uji.km')::uuid,
  current_setting('uji.item')::jsonb, current_setting('uji.lat250')::float8, 112.75, 50, null,
  gen_random_uuid())::text, true);
select set_config('uji.s_akurasi', public.buat_surat_titip(current_setting('uji.km')::uuid,
  current_setting('uji.item')::jsonb, current_setting('uji.lat150')::float8, 112.75, 150, null,
  gen_random_uuid())::text, true);
select set_config('uji.s_akurasi100', public.buat_surat_titip(current_setting('uji.km')::uuid,
  current_setting('uji.item')::jsonb, current_setting('uji.lat150')::float8, 112.75, 100, null,
  gen_random_uuid())::text, true);
select set_config('uji.s_mandiri', public.buat_surat_titip(current_setting('uji.km_mandiri')::uuid,
  current_setting('uji.item')::jsonb, -7.32, 112.75, 10, null, gen_random_uuid())::text, true);

select is(
  (select status_lokasi::text from public.surat_titip where id = current_setting('uji.s150')::uuid),
  'sesuai', 'sekitar 150 m dengan akurasi 50 m → sesuai'
);

select is(
  (select status_lokasi::text from public.surat_titip where id = current_setting('uji.s200')::uuid),
  'sesuai', 'tepat 200 m → sesuai'
);

select is(
  (select status_lokasi::text from public.surat_titip where id = current_setting('uji.s250')::uuid),
  'di_luar_area', 'sekitar 250 m → di luar area'
);

select is(
  (select status_lokasi::text from public.surat_titip where id = current_setting('uji.s_akurasi')::uuid),
  'tidak_tersedia', 'akurasi 150 m → tidak tersedia walau dekat'
);

select is(
  (select status_lokasi::text from public.surat_titip where id = current_setting('uji.s_akurasi100')::uuid),
  'sesuai', 'akurasi tepat 100 m masih dinilai'
);

select results_eq(
  $$ select lokasi is not null, akurasi_m, status_lokasi is null
       from public.surat_titip where id = current_setting('uji.s_mandiri')::uuid $$,
  $$ values (true, 10.0::numeric, true) $$,
  'toko mandiri tanpa pin: posisi tersimpan, status lokasi kosong'
);

select is(
  (select harga_setor from public.surat_titip_item where surat_titip_id = current_setting('uji.s_mandiri')::uuid),
  9500, 'toko mandiri memakai harga dari kesepakatannya sendiri'
);

select is(
  (select round(extensions.st_distance(
     (select lokasi from public.surat_titip where id = current_setting('uji.s200')::uuid),
     extensions.st_setsrid(extensions.st_makepoint(112.75, -7.27), 4326)::extensions.geography)::numeric, 2)),
  200.00::numeric, 'persiapan: titik uji 200 m memang berjarak 200,00 m dari pin'
);

-- ---------------------------------------------------------------------------
-- Setelah v2 disetujui, pengantaran baru memakai harga baru; pengantaran lama tetap.
-- ---------------------------------------------------------------------------

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002002", "role": "authenticated"}', true);
select public.setujui_kontrak((select id from public.kontrak
  where kemitraan_id = current_setting('uji.km')::uuid and versi = 2));

-- now() sama sepanjang transaksi tes, jadi v2 berlaku "sekarang" dan dipilih karena versinya lebih tinggi.
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002001", "role": "authenticated"}', true);
select set_config('uji.surat_v2', public.buat_surat_titip(current_setting('uji.km')::uuid,
  current_setting('uji.item')::jsonb, null, null, null, null, gen_random_uuid())::text, true);

select is(
  (select harga_setor from public.surat_titip_item where surat_titip_id = current_setting('uji.surat_v2')::uuid),
  10000, 'pengantaran setelah v2 disetujui mengunci harga setor 10.000'
);

select is(
  (select harga_setor from public.surat_titip_item where surat_titip_id = current_setting('uji.surat')::uuid),
  9600, 'pengantaran sebelumnya tetap 9.600'
);

-- ---------------------------------------------------------------------------
-- Tanpa kontrak berlaku
-- ---------------------------------------------------------------------------

reset role;
update public.kontrak set berlaku_sejak = now() + interval '1 day'
 where kemitraan_id = current_setting('uji.km_mandiri')::uuid;
set local role authenticated;

select throws_ok(
  $$ select public.buat_surat_titip(
       current_setting('uji.km_mandiri')::uuid, current_setting('uji.item')::jsonb,
       null, null, null, null, gen_random_uuid()) $$,
  'P0001', 'Belum ada kesepakatan harga yang berlaku untuk kemitraan ini.',
  'kemitraan tanpa kontrak yang berlaku ditolak'
);

select is(
  (select count(*)::int from public.surat_titip_item i join public.surat_titip s on s.id = i.surat_titip_id
    where s.dibuat_oleh = '00000000-0000-0000-0000-000000002001' and i.sisa <> i.jumlah),
  0, 'semua item baru punya sisa sama dengan jumlah'
);

select * from finish();
rollback;
