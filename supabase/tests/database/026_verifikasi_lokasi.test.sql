-- Tes verifikasi lokasi toko dari kunjungan berulang (keputusan pemilik 12 Des): minimal 3
-- kunjungan Sesuai lokasi di minimal 2 tanggal WIB sejak pin terakhir diubah, dari surat titip
-- atau hitung sisa dan dari UMKM mana pun. Ubah pin mencabut verifikasi. Toko mandiri tidak ikut.
-- Jalankan: npx supabase test db
-- Kunjungan disisipkan langsung sebagai admin dengan waktu dan status lokasi yang diatur, sehingga
-- trigger AFTER INSERT di surat_titip dan nota yang diuji.

begin;

create extension if not exists pgtap with schema extensions;

select plan(27);

-- Bu Sri dan Rina (UMKM); Kedai Dimas (A), Kedai Eka (B), Kedai Fajar (C) (toko terdaftar).
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000002611', 'sri26@contoh.test', '{"nama": "Bu Sri", "peran": "umkm"}'),
  ('00000000-0000-0000-0000-000000002612', 'rina26@contoh.test', '{"nama": "Rina", "peran": "umkm"}'),
  ('00000000-0000-0000-0000-000000002613', 'dimas26@contoh.test', '{"nama": "Dimas", "peran": "toko"}'),
  ('00000000-0000-0000-0000-000000002614', 'eka26@contoh.test', '{"nama": "Eka", "peran": "toko"}'),
  ('00000000-0000-0000-0000-000000002615', 'fajar26@contoh.test', '{"nama": "Fajar", "peran": "toko"}');

-- Waktu pada tanggal WIB hari ini + p_hari, jam p_jam WIB.
create function pg_temp.pada(p_hari integer, p_jam time)
returns timestamptz
language sql
stable
as $$
  select (((now() at time zone 'Asia/Jakarta')::date + p_hari)::timestamp + p_jam) at time zone 'Asia/Jakarta';
$$;

-- Satu kunjungan: 'surat' (surat titip) atau 'nota' (hitung sisa), dengan status lokasi tertentu.
create function pg_temp.kunjungan(p_jenis text, p_kemitraan uuid, p_pada timestamptz, p_status text)
returns void
language plpgsql
as $$
begin
  if p_jenis = 'surat' then
    insert into public.surat_titip (kemitraan_id, kontrak_id, diantar_pada, status_lokasi, dibuat_oleh, id_permintaan)
    select k.id, kt.id, p_pada, p_status::public.status_lokasi, k.umkm_id, gen_random_uuid()
      from public.kemitraan k join public.kontrak kt on kt.kemitraan_id = k.id and kt.versi = 1
     where k.id = p_kemitraan;
  else
    insert into public.nota (nomor, kemitraan_id, kontrak_id, dihitung_pada, status_lokasi, dibuat_oleh, id_permintaan)
    select 'NT-UJI26-' || substr(gen_random_uuid()::text, 1, 8), k.id, kt.id, p_pada,
           p_status::public.status_lokasi, k.umkm_id, gen_random_uuid()
      from public.kemitraan k join public.kontrak kt on kt.kemitraan_id = k.id and kt.versi = 1
     where k.id = p_kemitraan;
  end if;
end;
$$;

create function pg_temp.terverifikasi(p_toko uuid)
returns boolean
language sql
stable
as $$
  select t.lokasi_terverifikasi from public.toko t where t.id = p_toko;
$$;

set local role authenticated;

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002613", "role": "authenticated"}', true);
select public.simpan_profil_toko('Kedai Dimas', 'kafe', 'Jl. Gubeng 12', 'Gubeng', 'Surabaya',
  '{camilan}', -7.27, 112.75);
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002614", "role": "authenticated"}', true);
select public.simpan_profil_toko('Kedai Eka', 'warung', 'Jl. Eka 2', 'Gubeng', 'Surabaya',
  '{camilan}', -7.28, 112.76);
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002615", "role": "authenticated"}', true);
select public.simpan_profil_toko('Kedai Fajar', 'warung', 'Jl. Fajar 3', 'Gubeng', 'Surabaya',
  '{camilan}', -7.29, 112.74);

-- Bu Sri bermitra dengan A, B, C, dan toko mandiri Warung Bu Tini (berpin). Rina bermitra dengan A.
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002611", "role": "authenticated"}', true);
select public.simpan_profil_umkm('Dapur Bu Sri', '1_2_tahun', '5_25_juta', 'Rungkut', 'Surabaya');
select public.buat_produk('Keripik Tempe', 'camilan', 12000, 9600, 60, 6500);
select set_config('uji.harga_sri', (select jsonb_agg(jsonb_build_object('produk_id', id,
  'harga_jual', harga_jual, 'harga_setor', harga_setor_standar))::text
  from public.produk where umkm_id = '00000000-0000-0000-0000-000000002611'), true);
select set_config('uji.sa', public.ajukan_kemitraan('00000000-0000-0000-0000-000000002613',
  current_setting('uji.harga_sri')::jsonb, 'h_plus', 7)::text, true);
select set_config('uji.sb', public.ajukan_kemitraan('00000000-0000-0000-0000-000000002614',
  current_setting('uji.harga_sri')::jsonb, 'h_plus', 7)::text, true);
select set_config('uji.sc', public.ajukan_kemitraan('00000000-0000-0000-0000-000000002615',
  current_setting('uji.harga_sri')::jsonb, 'h_plus', 7)::text, true);
select set_config('uji.sm', public.catat_toko_mandiri('Warung Bu Tini',
  current_setting('uji.harga_sri')::jsonb, 'h_plus', 7, null, null, null,
  'Tini Rahayu', '6281234567890', 'Jl. Melati 3', -7.30, 112.73)::text, true);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002612", "role": "authenticated"}', true);
select public.simpan_profil_umkm('Dapur Rina', 'kurang_1_tahun', 'kurang_5_juta', 'Rungkut', 'Surabaya');
select public.buat_produk('Rengginang', 'camilan', 10000, 8000, 30, 5000);
select set_config('uji.ra', public.ajukan_kemitraan('00000000-0000-0000-0000-000000002613',
  (select jsonb_agg(jsonb_build_object('produk_id', id, 'harga_jual', harga_jual,
     'harga_setor', harga_setor_standar))
     from public.produk where umkm_id = '00000000-0000-0000-0000-000000002612'),
  'h_plus', 7)::text, true);

reset role;

-- Pin ketiga toko dianggap ditetapkan 30 hari lalu, agar kunjungan lampau dapat dihitung.
update public.toko set lokasi_diubah_pada = now() - interval '30 days'
 where id in ('00000000-0000-0000-0000-000000002613', '00000000-0000-0000-0000-000000002614',
              '00000000-0000-0000-0000-000000002615');

-- ---------------------------------------------------------------------------
-- Struktur dan pengaturan
-- ---------------------------------------------------------------------------

select has_column('public', 'toko', 'lokasi_diubah_pada', 'kolom toko.lokasi_diubah_pada ada');
select col_not_null('public', 'toko', 'lokasi_diubah_pada', 'lokasi_diubah_pada wajib terisi');
select is((select nilai #>> '{}' from public.pengaturan where kunci = 'verifikasi_kunjungan_min'), '3',
  'pengaturan verifikasi_kunjungan_min = 3');
select is((select nilai #>> '{}' from public.pengaturan where kunci = 'verifikasi_hari_min'), '2',
  'pengaturan verifikasi_hari_min = 2');
select is(pg_temp.terverifikasi('00000000-0000-0000-0000-000000002613'), false,
  'toko baru belum terverifikasi');

-- ---------------------------------------------------------------------------
-- Kedai Dimas (A): jumlah kunjungan, tanggal WIB, status lokasi, campuran sumber dan UMKM
-- ---------------------------------------------------------------------------

select pg_temp.kunjungan('surat', current_setting('uji.sa')::uuid, pg_temp.pada(-20, '09:00'), 'sesuai');
select pg_temp.kunjungan('nota', current_setting('uji.ra')::uuid, pg_temp.pada(-20, '13:00'), 'sesuai');
select is(pg_temp.terverifikasi('00000000-0000-0000-0000-000000002613'), false,
  'dua kunjungan sesuai: belum terverifikasi');

select pg_temp.kunjungan('surat', current_setting('uji.ra')::uuid, pg_temp.pada(-20, '19:00'), 'sesuai');
select is(pg_temp.terverifikasi('00000000-0000-0000-0000-000000002613'), false,
  'tiga kunjungan sesuai di satu tanggal WIB: belum terverifikasi');

select pg_temp.kunjungan('surat', current_setting('uji.sa')::uuid, pg_temp.pada(-19, '09:00'), 'di_luar_area');
select pg_temp.kunjungan('nota', current_setting('uji.sa')::uuid, pg_temp.pada(-18, '09:00'), 'tidak_tersedia');
select is(pg_temp.terverifikasi('00000000-0000-0000-0000-000000002613'), false,
  'kunjungan di luar area dan lokasi tidak tersedia di tanggal lain tidak dihitung');

select pg_temp.kunjungan('nota', current_setting('uji.sa')::uuid, pg_temp.pada(-16, '10:00'), 'sesuai');
select is(pg_temp.terverifikasi('00000000-0000-0000-0000-000000002613'), true,
  'kunjungan sesuai di tanggal kedua: terverifikasi (surat titip dan hitung sisa dari dua UMKM)');

-- ---------------------------------------------------------------------------
-- Toko mandiri tidak memengaruhi apa pun, juga setelah diklaim
-- ---------------------------------------------------------------------------

update public.toko_mandiri set diklaim_toko_id = '00000000-0000-0000-0000-000000002615'
 where id = (select toko_mandiri_id from public.kemitraan where id = current_setting('uji.sm')::uuid);
select pg_temp.kunjungan('surat', current_setting('uji.sm')::uuid, pg_temp.pada(-15, '09:00'), 'sesuai');
select pg_temp.kunjungan('nota', current_setting('uji.sm')::uuid, pg_temp.pada(-15, '12:00'), 'sesuai');
select pg_temp.kunjungan('surat', current_setting('uji.sm')::uuid, pg_temp.pada(-14, '09:00'), 'sesuai');

select is(pg_temp.terverifikasi('00000000-0000-0000-0000-000000002615'), false,
  'kunjungan ke toko mandiri yang diklaim tidak memverifikasi toko pengklaim');
select is((select count(*)::integer from public.toko
            where lokasi_terverifikasi
              and id in ('00000000-0000-0000-0000-000000002613', '00000000-0000-0000-0000-000000002614',
                         '00000000-0000-0000-0000-000000002615')), 1,
  'kunjungan toko mandiri tidak mengubah toko lain');

-- ---------------------------------------------------------------------------
-- Kedai Fajar (C): ambang dibaca dari tabel pengaturan; tanggal dihitung dalam WIB
-- ---------------------------------------------------------------------------

-- 23.30 dan 00.30 WIB: tanggal UTC sama, tanggal WIB berbeda.
select pg_temp.kunjungan('surat', current_setting('uji.sc')::uuid, pg_temp.pada(-10, '23:30'), 'sesuai');
select pg_temp.kunjungan('nota', current_setting('uji.sc')::uuid, pg_temp.pada(-9, '00:30'), 'sesuai');
select is(pg_temp.terverifikasi('00000000-0000-0000-0000-000000002615'), false,
  'dengan minimal 3 kunjungan, dua kunjungan belum cukup');

update public.pengaturan set nilai = '2' where kunci = 'verifikasi_kunjungan_min';
select privat.perbarui_verifikasi_lokasi('00000000-0000-0000-0000-000000002615');
select is(pg_temp.terverifikasi('00000000-0000-0000-0000-000000002615'), true,
  'minimal kunjungan dibaca dari pengaturan; 23.30 dan 00.30 WIB terhitung dua tanggal');
update public.pengaturan set nilai = '3' where kunci = 'verifikasi_kunjungan_min';

-- ---------------------------------------------------------------------------
-- Kedai Eka (B): ubah kolom lain, hak pemilik, ubah pin
-- ---------------------------------------------------------------------------

select pg_temp.kunjungan('surat', current_setting('uji.sb')::uuid, pg_temp.pada(-12, '09:00'), 'sesuai');
select pg_temp.kunjungan('nota', current_setting('uji.sb')::uuid, pg_temp.pada(-12, '15:00'), 'sesuai');
select pg_temp.kunjungan('surat', current_setting('uji.sb')::uuid, pg_temp.pada(-11, '09:00'), 'sesuai');
select is(pg_temp.terverifikasi('00000000-0000-0000-0000-000000002614'), true,
  'tiga kunjungan sesuai di dua tanggal: terverifikasi');
select set_config('uji.pin_b', (select lokasi_diubah_pada::text from public.toko
  where id = '00000000-0000-0000-0000-000000002614'), true);

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002614", "role": "authenticated"}', true);

-- Simpan profil tanpa menandai ulang pin: fungsi menulis ulang pin yang sama.
select public.simpan_profil_toko('Kedai Eka Baru', 'warung', 'Jl. Eka 2', 'Gubeng', 'Surabaya', '{camilan}');
select ok((select lokasi_terverifikasi and lokasi_diubah_pada = current_setting('uji.pin_b')::timestamptz
             from public.toko where id = '00000000-0000-0000-0000-000000002614'),
  'simpan profil dengan pin yang sama tidak mencabut verifikasi');

update public.toko set nama = 'Kedai Eka' where id = '00000000-0000-0000-0000-000000002614';
select ok((select lokasi_terverifikasi and lokasi_diubah_pada = current_setting('uji.pin_b')::timestamptz
             from public.toko where id = '00000000-0000-0000-0000-000000002614'),
  'ubah nama toko tidak mencabut verifikasi');

select throws_ok(
  $$ update public.toko set lokasi_diubah_pada = now() - interval '1 year'
      where id = '00000000-0000-0000-0000-000000002614' $$,
  '42501', 'permission denied for table toko',
  'pemilik tidak bisa mengubah lokasi_diubah_pada'
);

-- Pin ditandai ulang di titik lain.
select public.simpan_profil_toko('Kedai Eka', 'warung', 'Jl. Eka 2', 'Gubeng', 'Surabaya', '{camilan}',
  -7.285, 112.765);
select ok((select not lokasi_terverifikasi
                  and lokasi_diubah_pada = now()
                  and lokasi_diubah_pada > current_setting('uji.pin_b')::timestamptz
             from public.toko where id = '00000000-0000-0000-0000-000000002614'),
  'ubah pin mencabut verifikasi dan mencatat waktu pin diubah');

select throws_ok(
  $$ update public.toko set lokasi_terverifikasi = true
      where id = '00000000-0000-0000-0000-000000002614' $$,
  '42501', 'permission denied for table toko',
  'pemilik tidak bisa menandai lokasinya terverifikasi sendiri'
);

select throws_ok(
  $$ select privat.perbarui_verifikasi_lokasi('00000000-0000-0000-0000-000000002614') $$,
  '42501', null,
  'pengguna tidak bisa memanggil privat.perbarui_verifikasi_lokasi'
);

reset role;

select is(has_function_privilege('authenticated', 'privat.perbarui_verifikasi_lokasi(uuid)', 'execute'), false,
  'authenticated tidak punya hak menjalankan fungsi verifikasi');
select is(has_function_privilege('anon', 'privat.perbarui_verifikasi_lokasi(uuid)', 'execute'), false,
  'anon tidak punya hak menjalankan fungsi verifikasi');

select privat.perbarui_verifikasi_lokasi('00000000-0000-0000-0000-000000002614');
select is(pg_temp.terverifikasi('00000000-0000-0000-0000-000000002614'), false,
  'kunjungan sebelum pin diubah tidak dihitung lagi');

select pg_temp.kunjungan('surat', current_setting('uji.sb')::uuid, pg_temp.pada(1, '09:00'), 'sesuai');
select pg_temp.kunjungan('nota', current_setting('uji.sb')::uuid, pg_temp.pada(1, '14:00'), 'sesuai');
select pg_temp.kunjungan('surat', current_setting('uji.sb')::uuid, pg_temp.pada(1, '18:00'), 'sesuai');
select is(pg_temp.terverifikasi('00000000-0000-0000-0000-000000002614'), false,
  'tiga kunjungan baru di satu tanggal: belum terverifikasi');

select pg_temp.kunjungan('nota', current_setting('uji.sb')::uuid, pg_temp.pada(2, '09:00'), 'sesuai');
select is(pg_temp.terverifikasi('00000000-0000-0000-0000-000000002614'), true,
  'kunjungan baru di tanggal kedua: terverifikasi lagi');

-- Fungsi tidak pernah menurunkan verifikasi, walau ambang dinaikkan.
update public.pengaturan set nilai = '10' where kunci = 'verifikasi_kunjungan_min';
select privat.perbarui_verifikasi_lokasi('00000000-0000-0000-0000-000000002614');
select is(pg_temp.terverifikasi('00000000-0000-0000-0000-000000002614'), true,
  'menaikkan ambang tidak mencabut verifikasi yang sudah ada');
select is(pg_temp.terverifikasi('00000000-0000-0000-0000-000000002613'), true,
  'ubah pin Kedai Eka tidak memengaruhi Kedai Dimas');

select * from finish();
rollback;
