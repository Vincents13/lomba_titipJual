-- Tes kemitraan dan kontrak berversi (cerita Bu Sri dan Kedai Dimas).
-- Jalankan: npx supabase test db
-- Semua perubahan dibatalkan di akhir (rollback).

begin;

create extension if not exists pgtap with schema extensions;

select plan(37);

-- Bu Sri (UMKM), Dimas (toko), Rina (UMKM lain), Toko Tutup (saklar menerima titipan mati).
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000d1', 'sri3@contoh.test', '{"nama": "Bu Sri", "peran": "umkm"}'),
  ('00000000-0000-0000-0000-0000000000d2', 'dimas3@contoh.test', '{"nama": "Dimas", "peran": "toko"}'),
  ('00000000-0000-0000-0000-0000000000d3', 'rina3@contoh.test', '{"nama": "Rina", "peran": "umkm"}'),
  ('00000000-0000-0000-0000-0000000000d4', 'tutup3@contoh.test', '{"nama": "Pak Tutup", "peran": "toko"}');

set local role authenticated;

-- Profil dan produk ----------------------------------------------------------

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000d1", "role": "authenticated"}', true);
select public.simpan_profil_umkm('Dapur Bu Sri', '1_2_tahun', '5_25_juta', 'Rungkut', 'Surabaya');
select public.buat_produk('Keripik Tempe', 'camilan', 12000, 9600, 60, 6500);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000d3", "role": "authenticated"}', true);
select public.simpan_profil_umkm('Dapur Rina', 'kurang_1_tahun', 'kurang_5_juta', 'Gubeng', 'Surabaya');
select public.buat_produk('Rempeyek', 'camilan', 10000, 8000, 30);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000d2", "role": "authenticated"}', true);
select public.simpan_profil_toko('Kedai Dimas', 'kafe', 'Jl. Gubeng 12', 'Gubeng', 'Surabaya',
  '{camilan}', -7.27, 112.75);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000d4", "role": "authenticated"}', true);
select public.simpan_profil_toko('Toko Tutup', 'warung', 'Jl. Tutup 1', 'Gubeng', 'Surabaya',
  '{camilan}', -7.28, 112.76);
update public.toko set menerima_titipan = false where id = '00000000-0000-0000-0000-0000000000d4';

-- ---------------------------------------------------------------------------
-- Bu Sri mengajukan titip
-- ---------------------------------------------------------------------------

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000d1", "role": "authenticated"}', true);

select lives_ok(
  $$ select public.ajukan_kemitraan(
       '00000000-0000-0000-0000-0000000000d2',
       jsonb_build_array(jsonb_build_object(
         'produk_id', (select id from public.produk where nama = 'Keripik Tempe' and umkm_id = '00000000-0000-0000-0000-0000000000d1'),
         'harga_jual', 12000, 'harga_setor', 9600)),
       'h_plus', 7, null, null, null, 'Halo Mas Dimas, saya ingin titip keripik.') $$,
  'UMKM mengajukan titip dengan harga per produk'
);

select results_eq(
  $$ select k.status::text, kt.versi, kt.disetujui_umkm_pada is not null,
            kt.disetujui_toko_pada is null, kt.berlaku_sejak is null, kt.aturan_retur
       from public.kemitraan k join public.kontrak kt on kt.kemitraan_id = k.id $$,
  $$ values ('diajukan'::text, 1, true, true, true,
             'Barang rusak atau kedaluwarsa dikembalikan ke UMKM dan tidak ditagih.'::text) $$,
  'pengajuan tersimpan sebagai kontrak v1 yang sudah disetujui UMKM, aturan retur bawaan terisi'
);

select is(
  (select count(*)::int from public.pesan),
  1,
  'pesan pembuka tersimpan di chat pengajuan'
);

select is(
  (select count(*)::int from public.kontrak_berlaku(
     (select id from public.kemitraan where toko_id = '00000000-0000-0000-0000-0000000000d2'))),
  0,
  'belum ada kontrak yang berlaku sebelum toko menyetujui'
);

select throws_ok(
  $$ select public.ajukan_kemitraan('00000000-0000-0000-0000-0000000000d2',
       jsonb_build_array(jsonb_build_object(
         'produk_id', (select id from public.produk where nama = 'Keripik Tempe' and umkm_id = '00000000-0000-0000-0000-0000000000d1'),
         'harga_jual', 12000, 'harga_setor', 9600)),
       'saat_kunjungan') $$,
  '23505', null,
  'tidak bisa mengajukan dua kali ke toko yang sama selama masih berjalan'
);

select throws_ok(
  $$ select public.ajukan_kemitraan('00000000-0000-0000-0000-0000000000d4',
       jsonb_build_array(jsonb_build_object(
         'produk_id', (select id from public.produk where nama = 'Keripik Tempe' and umkm_id = '00000000-0000-0000-0000-0000000000d1'),
         'harga_jual', 12000, 'harga_setor', 9600)),
       'saat_kunjungan') $$,
  'P0001', 'Toko ini sedang tidak menerima titipan.',
  'toko yang mematikan saklar menerima titipan tidak bisa diajukan'
);

select throws_ok(
  $$ select public.ajukan_kemitraan('00000000-0000-0000-0000-0000000000d4',
       jsonb_build_array(jsonb_build_object(
         'produk_id', (select id from public.produk where nama = 'Rempeyek' and umkm_id = '00000000-0000-0000-0000-0000000000d3'),
         'harga_jual', 10000, 'harga_setor', 8000)),
       'saat_kunjungan') $$,
  'P0001', null,
  'saklar diperiksa sebelum isi kontrak'
);

select throws_ok(
  $$ select public.usulkan_perubahan_kontrak(
       (select id from public.kemitraan where toko_id = '00000000-0000-0000-0000-0000000000d2'),
       jsonb_build_array(jsonb_build_object(
         'produk_id', (select id from public.produk where nama = 'Keripik Tempe' and umkm_id = '00000000-0000-0000-0000-0000000000d1'),
         'harga_jual', 12000, 'harga_setor', 13000)),
       'saat_kunjungan', null, null, 'Retur diganti') $$,
  '22023', 'Harga setor tidak boleh lebih besar dari harga jual.',
  'harga setor lebih besar dari harga jual ditolak'
);

select throws_ok(
  $$ select public.usulkan_perubahan_kontrak(
       (select id from public.kemitraan where toko_id = '00000000-0000-0000-0000-0000000000d2'),
       jsonb_build_array(jsonb_build_object(
         'produk_id', (select id from public.produk where umkm_id = '00000000-0000-0000-0000-0000000000d3'),
         'harga_jual', 10000, 'harga_setor', 8000)),
       'saat_kunjungan', null, null, 'Retur diganti') $$,
  '22023', 'Ada produk yang tidak aktif atau bukan milik UMKM ini.',
  'produk milik UMKM lain tidak bisa dimasukkan ke kontrak'
);

select throws_ok(
  $$ select public.usulkan_perubahan_kontrak(
       (select id from public.kemitraan where toko_id = '00000000-0000-0000-0000-0000000000d2'),
       jsonb_build_array(jsonb_build_object(
         'produk_id', (select id from public.produk where nama = 'Keripik Tempe' and umkm_id = '00000000-0000-0000-0000-0000000000d1'),
         'harga_jual', 12000, 'harga_setor', 9600)),
       'tanggal_tetap', null, 31, 'Retur diganti') $$,
  '22023', 'Tanggal jatuh tempo harus antara 1 dan 28.',
  'tanggal tetap di luar 1–28 ditolak'
);

select throws_ok(
  $$ select public.setujui_kontrak((select id from public.kontrak where versi = 1)) $$,
  'P0001', 'Kamu sudah menyetujui versi ini. Menunggu pihak lain.',
  'pengusul tidak bisa menyetujui usulannya sendiri dua kali'
);

-- ---------------------------------------------------------------------------
-- Pihak luar tidak bisa melihat atau mengubah
-- ---------------------------------------------------------------------------

-- Simpan id kontrak v1 (dibaca sebagai admin database) untuk dipakai pihak luar.
reset role;
select set_config('uji.kontrak_v1', (select kt.id::text from public.kontrak kt
  join public.kemitraan k on k.id = kt.kemitraan_id
  where kt.versi = 1 and k.toko_id = '00000000-0000-0000-0000-0000000000d2'), true);
set local role authenticated;

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000d3", "role": "authenticated"}', true);

select is(
  (select count(*)::int from public.kemitraan) + (select count(*)::int from public.kontrak),
  0,
  'UMKM lain tidak bisa melihat kemitraan dan kontrak orang lain'
);

select throws_ok(
  $$ select public.setujui_kontrak(current_setting('uji.kontrak_v1')::uuid) $$,
  '42501', null,
  'UMKM lain tidak bisa menyetujui kontrak orang lain walau tahu id-nya'
);

select throws_ok(
  $$ select privat.tulis_versi_kontrak(null, null, null, 'saat_kunjungan', null, null, null, null) $$,
  '42501', null,
  'fungsi pembantu tidak bisa dipanggil langsung oleh pengguna'
);

-- ---------------------------------------------------------------------------
-- Dimas menerima pengajuan dan mengusulkan balasan
-- ---------------------------------------------------------------------------

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000d2", "role": "authenticated"}', true);

select is(
  (select count(*)::int from public.notifikasi where jenis = 'pengajuan_baru'),
  1,
  'toko mendapat notifikasi pengajuan baru'
);

select is(
  (select nama from public.produk where nama = 'Keripik Tempe' and umkm_id = '00000000-0000-0000-0000-0000000000d1'),
  'Keripik Tempe',
  'toko bisa membaca produk yang diajukan'
);

select lives_ok(
  $$ select public.usulkan_perubahan_kontrak(
       (select id from public.kemitraan),
       jsonb_build_array(jsonb_build_object(
         'produk_id', (select id from public.produk where nama = 'Keripik Tempe' and umkm_id = '00000000-0000-0000-0000-0000000000d1'),
         'harga_jual', 12000, 'harga_setor', 9000)),
       'tanggal_tetap', null, 25, 'Retur maksimal 2 hari sebelum kedaluwarsa.') $$,
  'toko mengusulkan balasan (versi 2) dengan harga setor berbeda'
);

select results_eq(
  $$ select versi, status_versi from public.kontrak_dengan_status order by versi $$,
  $$ values (1, 'digantikan'::text), (2, 'menunggu'::text) $$,
  'usulan balasan menggantikan usulan awal yang masih menunggu'
);

select throws_ok(
  $$ select public.setujui_kontrak((select id from public.kontrak where versi = 1)) $$,
  'P0001', 'Sudah ada usulan yang lebih baru. Muat ulang halaman.',
  'versi yang sudah digantikan tidak bisa disetujui'
);

-- ---------------------------------------------------------------------------
-- Bu Sri menyetujui balasan: kontrak berlaku, kemitraan aktif
-- ---------------------------------------------------------------------------

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000d1", "role": "authenticated"}', true);

select lives_ok(
  $$ select public.setujui_kontrak((select id from public.kontrak where versi = 2)) $$,
  'UMKM menyetujui usulan balasan toko'
);

select results_eq(
  $$ select k.status::text, b.versi, b.jenis_jatuh_tempo::text, b.jatuh_tempo_tanggal, i.harga_setor
       from public.kemitraan k
       cross join lateral public.kontrak_berlaku(k.id) b
       join public.kontrak_item i on i.kontrak_id = b.id $$,
  $$ values ('aktif'::text, 2, 'tanggal_tetap'::text, 25, 9000) $$,
  'kemitraan aktif dan kontrak v2 berlaku dengan harga setor Rp9.000'
);

select lives_ok(
  $$ select public.usulkan_perubahan_kontrak(
       (select id from public.kemitraan),
       jsonb_build_array(jsonb_build_object(
         'produk_id', (select id from public.produk where nama = 'Keripik Tempe' and umkm_id = '00000000-0000-0000-0000-0000000000d1'),
         'harga_jual', 12000, 'harga_setor', 9600)),
       'tanggal_tetap', null, 25, 'Retur maksimal 2 hari sebelum kedaluwarsa.') $$,
  'UMKM mengusulkan kenaikan harga setor (versi 3) saat kemitraan aktif'
);

select is(
  (select versi from public.kontrak_berlaku((select id from public.kemitraan))),
  2,
  'selama usulan v3 menunggu, versi 2 tetap berlaku'
);

select throws_ok(
  $$ select public.tolak_kontrak((select id from public.kontrak where versi = 3)) $$,
  'P0001', null,
  'UMKM tidak bisa menolak usulannya sendiri'
);

-- ---------------------------------------------------------------------------
-- Dimas menolak usulan v3: kemitraan tetap aktif dengan v2
-- ---------------------------------------------------------------------------

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000d2", "role": "authenticated"}', true);

select lives_ok(
  $$ select public.tolak_kontrak((select id from public.kontrak where versi = 3), 'Belum bisa naik bulan ini.') $$,
  'toko menolak usulan kenaikan harga'
);

select results_eq(
  $$ select k.status::text, (select versi from public.kontrak_berlaku(k.id)),
            (select status_versi from public.kontrak_dengan_status where versi = 3),
            (select alasan_tolak from public.kontrak where versi = 3)
       from public.kemitraan k $$,
  $$ values ('aktif'::text, 2, 'ditolak'::text, 'Belum bisa naik bulan ini.'::text) $$,
  'penolakan saat aktif hanya menolak versi itu, versi 2 tetap berlaku'
);

-- ---------------------------------------------------------------------------
-- Mengakhiri kemitraan: harus rak kosong dan nota lunas
-- ---------------------------------------------------------------------------

reset role;
insert into public.surat_titip (id, kemitraan_id, kontrak_id, dibuat_oleh, id_permintaan)
select '00000000-0000-0000-0000-0000000000e1', k.id, b.id,
       '00000000-0000-0000-0000-0000000000d1', gen_random_uuid()
  from public.kemitraan k cross join lateral public.kontrak_berlaku(k.id) b
 where k.umkm_id = '00000000-0000-0000-0000-0000000000d1' and k.toko_id = '00000000-0000-0000-0000-0000000000d2';
insert into public.surat_titip_item (surat_titip_id, produk_id, jumlah, sisa, kedaluwarsa, harga_jual, harga_setor)
select '00000000-0000-0000-0000-0000000000e1', p.id, 30, 8, current_date + 30, 12000, 9000
  from public.produk p where p.umkm_id = '00000000-0000-0000-0000-0000000000d1';
set local role authenticated;

select throws_ok(
  $$ select public.akhiri_kemitraan((select id from public.kemitraan)) $$,
  'P0001', 'Masih ada 8 barang di rak. Lakukan hitung sisa dan tarik barangnya dulu.',
  'kemitraan tidak bisa diakhiri selama masih ada barang di rak'
);

reset role;
update public.surat_titip_item set sisa = 0 where surat_titip_id = '00000000-0000-0000-0000-0000000000e1';
insert into public.nota (nomor, kemitraan_id, kontrak_id, status, total_tagihan, dibuat_oleh, id_permintaan)
select 'NT-UJI-1', s.kemitraan_id, s.kontrak_id, 'belum_dibayar', 192000,
       '00000000-0000-0000-0000-0000000000d1', gen_random_uuid()
  from public.surat_titip s where s.id = '00000000-0000-0000-0000-0000000000e1';
set local role authenticated;

select throws_ok(
  $$ select public.akhiri_kemitraan((select id from public.kemitraan)) $$,
  'P0001', 'Masih ada 1 nota yang belum lunas.',
  'kemitraan tidak bisa diakhiri selama ada nota yang belum lunas'
);

reset role;
update public.nota set status = 'lunas', lunas_pada = now() where nomor = 'NT-UJI-1';
set local role authenticated;

select lives_ok(
  $$ select public.akhiri_kemitraan((select id from public.kemitraan)) $$,
  'kemitraan bisa diakhiri setelah rak kosong dan nota lunas'
);

select results_eq(
  $$ select status::text, diakhiri_oleh from public.kemitraan $$,
  $$ values ('berakhir'::text, '00000000-0000-0000-0000-0000000000d2'::uuid) $$,
  'kemitraan berakhir dan riwayatnya tetap tersimpan'
);

-- ---------------------------------------------------------------------------
-- Pengajuan baru setelah berakhir: ditolak toko, lalu dibatalkan UMKM
-- ---------------------------------------------------------------------------

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000d1", "role": "authenticated"}', true);

select lives_ok(
  $$ select public.ajukan_kemitraan('00000000-0000-0000-0000-0000000000d2',
       jsonb_build_array(jsonb_build_object(
         'produk_id', (select id from public.produk where nama = 'Keripik Tempe' and umkm_id = '00000000-0000-0000-0000-0000000000d1'),
         'harga_jual', 12000, 'harga_setor', 9600)),
       'saat_kunjungan') $$,
  'UMKM boleh mengajukan lagi setelah kemitraan sebelumnya berakhir'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000d2", "role": "authenticated"}', true);

select lives_ok(
  $$ select public.tolak_kontrak(
       (select kt.id from public.kontrak kt join public.kemitraan k on k.id = kt.kemitraan_id
         where k.status = 'diajukan')) $$,
  'toko menolak pengajuan'
);

select is(
  (select count(*)::int from public.kemitraan where status = 'ditolak'),
  1,
  'penolakan toko saat pengajuan membuat kemitraan ditolak'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000d1", "role": "authenticated"}', true);

select public.ajukan_kemitraan('00000000-0000-0000-0000-0000000000d2',
  jsonb_build_array(jsonb_build_object(
    'produk_id', (select id from public.produk where nama = 'Keripik Tempe' and umkm_id = '00000000-0000-0000-0000-0000000000d1'),
    'harga_jual', 12000, 'harga_setor', 9600)),
  'saat_kunjungan');

select lives_ok(
  $$ select public.batalkan_pengajuan((select id from public.kemitraan where status = 'diajukan')) $$,
  'UMKM membatalkan pengajuan yang belum dijawab'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000d2", "role": "authenticated"}', true);

select throws_ok(
  $$ select public.setujui_kontrak(
       (select kt.id from public.kontrak kt join public.kemitraan k on k.id = kt.kemitraan_id
         where k.status = 'berakhir' and k.diakhiri_oleh = '00000000-0000-0000-0000-0000000000d1')) $$,
  'P0001', 'Kemitraan ini sudah tidak berjalan.',
  'pengajuan yang sudah dibatalkan tidak bisa disetujui toko'
);

select throws_ok(
  $$ select public.batalkan_pengajuan((select id from public.kemitraan limit 1)) $$,
  '42501', null,
  'toko tidak bisa memakai tombol batalkan milik UMKM'
);

-- ---------------------------------------------------------------------------
-- Pengunjung tanpa login
-- ---------------------------------------------------------------------------

reset role;
set local role anon;

select throws_ok(
  $$ select public.ajukan_kemitraan('00000000-0000-0000-0000-0000000000d2', '[]'::jsonb, 'saat_kunjungan') $$,
  '42501', null,
  'pengunjung tanpa login tidak bisa mengajukan titip'
);

select * from finish();

rollback;
