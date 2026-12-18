-- Tes panel admin: verifikasi akun dengan foto KTP, laporan profil, dan pengaturan.
-- Jalankan: npx supabase test db
--   a91 Bu Sri (UMKM)   a92 Dimas (toko)   a93 Admin   a94 UMKM lain

begin;

create extension if not exists pgtap with schema extensions;

select plan(36);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a9', 'admin9@contoh.test', '{"nama": "Admin"}'),
  ('00000000-0000-0000-0000-000000000091', 'sri9@contoh.test', '{"nama": "Bu Sri", "peran": "umkm"}'),
  ('00000000-0000-0000-0000-000000000092', 'dimas9@contoh.test', '{"nama": "Dimas", "peran": "toko"}'),
  ('00000000-0000-0000-0000-000000000094', 'lain9@contoh.test', '{"nama": "UMKM Lain", "peran": "umkm"}');

update public.profiles set is_admin = true where id = '00000000-0000-0000-0000-0000000000a9';
update public.profiles set no_wa = '081234567890'
 where id in ('00000000-0000-0000-0000-000000000091', '00000000-0000-0000-0000-000000000092',
              '00000000-0000-0000-0000-000000000094');

insert into public.umkm (id, nama_usaha, lama_usaha, kelurahan, kota) values
  ('00000000-0000-0000-0000-000000000091', 'Dapur Bu Sri', 'kurang_1_tahun', 'Gubeng', 'Surabaya'),
  ('00000000-0000-0000-0000-000000000094', 'Dapur Lain', 'kurang_1_tahun', 'Gubeng', 'Surabaya');
insert into public.toko (id, nama, jenis, alamat, kota, lokasi) values
  ('00000000-0000-0000-0000-000000000092', 'Kedai Dimas', 'kafe', 'Jl. Gubeng 12', 'Surabaya',
   extensions.st_point(112.75, -7.27, 4326)::extensions.geography);

-- Foto KTP Bu Sri sudah terunggah ke foldernya sendiri.
insert into storage.objects (bucket_id, name, owner) values
  ('ktp', '00000000-0000-0000-0000-000000000091/11111111-1111-4111-8111-111111111111.jpg',
   '00000000-0000-0000-0000-000000000091');

set local role authenticated;

-- ===== Verifikasi =====
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000000091", "role": "authenticated"}', true);

select throws_ok(
  $$ select public.ajukan_verifikasi('00000000-0000-0000-0000-000000000091/22222222-2222-4222-8222-222222222222.jpg', '3578010101900001', 'Sri Wahyuni') $$,
  '22023', 'Foto KTP belum terunggah.',
  'verifikasi ditolak bila foto KTP belum ada di Storage'
);

select throws_ok(
  $$ select public.ajukan_verifikasi('00000000-0000-0000-0000-000000000094/11111111-1111-4111-8111-111111111111.jpg', '3578010101900001', 'Sri Wahyuni') $$,
  '22023', 'Foto KTP belum terunggah.',
  'tidak bisa memakai path di folder pengguna lain'
);

select throws_ok(
  $$ select public.ajukan_verifikasi('00000000-0000-0000-0000-000000000091/11111111-1111-4111-8111-111111111111.jpg', '12345', 'Sri Wahyuni') $$,
  '22023', 'NIK harus 16 angka sesuai KTP.',
  'NIK harus 16 angka'
);

select lives_ok(
  $$ select public.ajukan_verifikasi('00000000-0000-0000-0000-000000000091/11111111-1111-4111-8111-111111111111.jpg', '3578010101900001', 'Sri Wahyuni') $$,
  'UMKM mengajukan verifikasi dengan foto KTP'
);

select results_eq(
  $$ select status::text, no_wa, alamat, nik, nama_ktp from public.verifikasi_akun
      where pengguna_id = '00000000-0000-0000-0000-000000000091' $$,
  $$ values ('menunggu', '081234567890', 'Gubeng, Surabaya', '3578010101900001', 'Sri Wahyuni') $$,
  'permintaan menyimpan salinan nomor WA dan alamat yang diperiksa'
);

select throws_ok(
  $$ select public.ajukan_verifikasi('00000000-0000-0000-0000-000000000091/11111111-1111-4111-8111-111111111111.jpg', '3578010101900001', 'Sri Wahyuni') $$,
  '22023', 'Permintaan verifikasi sebelumnya masih diperiksa admin.',
  'hanya satu permintaan menunggu per akun'
);

select throws_ok(
  $$ update public.umkm set terverifikasi_pada = now() where id = '00000000-0000-0000-0000-000000000091' $$,
  '42501', null,
  'pengguna tidak bisa memberi lencana untuk dirinya sendiri'
);

select throws_ok(
  $$ select public.putuskan_verifikasi((select id from public.verifikasi_akun limit 1), true) $$,
  '42501', 'Hanya admin yang dapat melakukan ini.',
  'pengguna biasa tidak bisa memutuskan verifikasi'
);

-- UMKM lain tidak melihat permintaan maupun foto KTP Bu Sri.
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000000094", "role": "authenticated"}', true);
select is(
  (select count(*)::int from public.verifikasi_akun), 0,
  'pengguna lain tidak melihat permintaan verifikasi'
);
select is(
  (select count(*)::int from storage.objects where bucket_id = 'ktp'), 0,
  'pengguna lain tidak bisa membaca foto KTP'
);

-- Admin
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000a9", "role": "authenticated"}', true);

select is(
  (select count(*)::int from public.notifikasi where jenis = 'verifikasi_baru'), 1,
  'admin mendapat notifikasi permintaan verifikasi'
);
select is(
  (select count(*)::int from storage.objects where bucket_id = 'ktp'
      and name like '00000000-0000-0000-0000-000000000091/%'), 1,
  'admin bisa membuka foto KTP untuk diperiksa'
);

select throws_ok(
  $$ select public.putuskan_verifikasi(
       (select id from public.verifikasi_akun where pengguna_id = '00000000-0000-0000-0000-000000000091'), false, '  ') $$,
  '22023', 'Tulis alasan penolakan agar pengguna tahu yang harus diperbaiki.',
  'penolakan wajib beralasan'
);

select is(
  public.putuskan_verifikasi(
    (select id from public.verifikasi_akun where pengguna_id = '00000000-0000-0000-0000-000000000091'), true),
  '00000000-0000-0000-0000-000000000091/11111111-1111-4111-8111-111111111111.jpg',
  'admin menyetujui dan menerima path foto untuk dihapus'
);

select ok(
  (select terverifikasi_pada is not null from public.umkm where id = '00000000-0000-0000-0000-000000000091'),
  'UMKM mendapat lencana Terverifikasi'
);
select ok(
  (select ktp_path is null and status = 'disetujui' from public.verifikasi_akun
     where pengguna_id = '00000000-0000-0000-0000-000000000091'),
  'path foto KTP dikosongkan setelah diputuskan'
);
select is(
  (select nik from public.verifikasi_akun where pengguna_id = '00000000-0000-0000-0000-000000000091'),
  '************0001',
  'NIK disamarkan menjadi 4 digit terakhir setelah diputuskan'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000000091", "role": "authenticated"}', true);
select is(
  (select count(*)::int from public.notifikasi where jenis = 'verifikasi_disetujui'), 1,
  'pengguna diberi tahu verifikasinya disetujui'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000a9", "role": "authenticated"}', true);
select lives_ok(
  $$ select public.cabut_verifikasi('00000000-0000-0000-0000-000000000091', 'Toko sudah tutup permanen.') $$,
  'admin bisa mencabut lencana'
);
select ok(
  (select terverifikasi_pada is null from public.umkm where id = '00000000-0000-0000-0000-000000000091'),
  'lencana hilang setelah dicabut'
);

-- ===== Laporan =====
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000000091", "role": "authenticated"}', true);

select throws_ok(
  $$ select public.laporkan_profil('00000000-0000-0000-0000-000000000091', 'data_palsu') $$,
  '22023', 'Tidak bisa melaporkan profil sendiri.',
  'tidak bisa melaporkan diri sendiri'
);
select throws_ok(
  $$ select public.laporkan_profil('00000000-0000-0000-0000-000000000092', 'lainnya') $$,
  '22023', 'Jelaskan masalahnya di catatan.',
  'alasan lainnya wajib diberi catatan'
);
select lives_ok(
  $$ select public.laporkan_profil('00000000-0000-0000-0000-000000000092', 'tutup_permanen', 'Sudah tutup sejak November.') $$,
  'UMKM melaporkan toko yang sudah tutup'
);
select throws_ok(
  $$ select public.laporkan_profil('00000000-0000-0000-0000-000000000092', 'alamat_salah') $$,
  '22023', 'Laporanmu untuk profil ini masih diperiksa admin.',
  'satu laporan terbuka per pelapor dan terlapor'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000000092", "role": "authenticated"}', true);
select is(
  (select count(*)::int from public.laporan), 0,
  'terlapor tidak melihat laporan maupun pelapornya'
);
select throws_ok(
  $$ select public.tangani_laporan((select id from public.laporan limit 1), 'diabaikan') $$,
  '42501', 'Hanya admin yang dapat melakukan ini.',
  'pengguna biasa tidak bisa menangani laporan'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000a9", "role": "authenticated"}', true);
select lives_ok(
  $$ select public.tangani_laporan(
       (select id from public.laporan where terlapor_id = '00000000-0000-0000-0000-000000000092'),
       'ditindaklanjuti', 'Sudah dicek lewat WA.') $$,
  'admin menindaklanjuti laporan'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000000091", "role": "authenticated"}', true);
select is(
  (select count(*)::int from public.notifikasi where jenis = 'laporan_ditangani'), 1,
  'pelapor diberi tahu laporannya ditangani'
);

-- ===== Pengaturan =====
select throws_ok(
  $$ select public.ubah_pengaturan('lunas_otomatis_hari', '10') $$,
  '42501', 'Hanya admin yang dapat melakukan ini.',
  'pengguna biasa tidak bisa mengubah pengaturan'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000a9", "role": "authenticated"}', true);

select throws_ok(
  $$ update public.pengaturan set nilai = '1' where kunci = 'lunas_otomatis_hari' $$,
  '42501', null,
  'admin pun tidak bisa melewati validasi dengan update langsung'
);
select throws_ok(
  $$ select public.ubah_pengaturan('lunas_otomatis_hari', '6') $$,
  '22023', 'Batas lunas otomatis harus lebih besar dari hari pengingat.',
  'lunas otomatis tidak boleh jatuh sebelum hari pengingat terakhir'
);
select throws_ok(
  $$ select public.ubah_pengaturan('gps_radius_m', '"dua ratus"') $$,
  '22023', 'Isi dengan angka bulat.',
  'angka wajib bulat'
);
select lives_ok(
  $$ select public.ubah_pengaturan('pengingat_lunas_hari', '[5, 2]') $$,
  'admin mengubah hari pengingat lunas'
);
select results_eq(
  $$ select (select nilai from public.pengaturan where kunci = 'pengingat_lunas_hari'),
            (select rincian->'menjadi' from public.log_admin where aksi = 'ubah_pengaturan'
               and sasaran = 'pengingat_lunas_hari' order by id desc limit 1) $$,
  $$ values ('[2, 5]'::jsonb, '[2, 5]'::jsonb) $$,
  'hari pengingat diurutkan dan perubahan tercatat di log admin'
);

-- Batas pendapatan 30 hari label Sedang Merintis bisa diubah admin (uji akhir 18 Des).
select lives_ok(
  $$ select public.ubah_pengaturan('label_omzet_maks', '30000000') $$,
  'admin mengubah batas pendapatan 30 hari label Sedang Merintis'
);
select throws_ok(
  $$ select public.ubah_pengaturan('label_omzet_maks', '500000') $$,
  '22023', null,
  'batas pendapatan di bawah Rp1 juta ditolak'
);

reset role;
select * from finish();
rollback;
