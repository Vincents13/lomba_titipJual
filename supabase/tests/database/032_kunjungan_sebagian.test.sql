-- Tes kunjungan sebagian (keputusan pemilik 16 Des).
-- Jalankan: npx supabase test db
-- Bu Sri titip ke Kedai Nol: Donat 20 (masa titip habis hari ini) dan Keripik 30 (masa titip
-- masih 14 hari). Donat dihitung sendiri: kembali 3 → laku 17 × Rp4.000 = Rp68.000. Keripik
-- dihitung kemudian: 12 tetap di rak, 0 dibawa pulang → laku 18 × Rp9.600 = Rp172.800.

begin;

create extension if not exists pgtap with schema extensions;

select plan(13);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000003211', 'sri32@contoh.test', '{"nama": "Bu Sri", "peran": "umkm"}'),
  ('00000000-0000-0000-0000-000000003212', 'nol32@contoh.test', '{"nama": "Pak Nol", "peran": "toko"}');

create function pg_temp.sebagai(p uuid)
returns void
language sql
as $$
  select set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
$$;

create function pg_temp.baris(p_produk text, p_tetap integer, p_kembali integer)
returns jsonb
language sql
as $$
  select jsonb_build_object('produk_id', current_setting(p_produk), 'tetap', p_tetap, 'kembali', p_kembali);
$$;

set local role authenticated;

select pg_temp.sebagai('00000000-0000-0000-0000-000000003212');
select public.simpan_profil_toko('Kedai Nol', 'warung', 'Jl. Nol 1', 'Gubeng', 'Surabaya',
  '{camilan}', -7.28, 112.76);

select pg_temp.sebagai('00000000-0000-0000-0000-000000003211');
select public.simpan_profil_umkm('Dapur Bu Sri', '1_2_tahun', '5_25_juta', 'Rungkut', 'Surabaya');
select public.buat_produk('Keripik Tempe', 'camilan', 12000, 9600, 60, 6500);
select public.buat_produk('Donat Kentang', 'camilan', 5000, 4000, 2, 2500);
select set_config('uji.keripik', (select id::text from public.produk
  where umkm_id = '00000000-0000-0000-0000-000000003211' and nama = 'Keripik Tempe'), true);
select set_config('uji.donat', (select id::text from public.produk
  where umkm_id = '00000000-0000-0000-0000-000000003211' and nama = 'Donat Kentang'), true);
select set_config('uji.km', public.ajukan_kemitraan('00000000-0000-0000-0000-000000003212',
  jsonb_build_array(
    jsonb_build_object('produk_id', current_setting('uji.keripik'), 'harga_jual', 12000, 'harga_setor', 9600),
    jsonb_build_object('produk_id', current_setting('uji.donat'), 'harga_jual', 5000, 'harga_setor', 4000)),
  'saat_kunjungan', null, null, 'Barang rusak dikembalikan saat kunjungan.', null, null)::text, true);

select pg_temp.sebagai('00000000-0000-0000-0000-000000003212');
select public.setujui_kontrak((select id from public.kontrak
  where kemitraan_id = current_setting('uji.km')::uuid and versi = 1));

reset role;
with s as (
  insert into public.surat_titip (kemitraan_id, kontrak_id, diantar_pada, dibuat_oleh, id_permintaan)
  select k.id, kt.id, now() - interval '2 days', k.umkm_id, gen_random_uuid()
    from public.kemitraan k join public.kontrak kt on kt.kemitraan_id = k.id and kt.versi = 1
   where k.id = current_setting('uji.km')::uuid
  returning id
)
insert into public.surat_titip_item (surat_titip_id, produk_id, jumlah, sisa, kedaluwarsa, harga_jual, harga_setor)
select s.id, current_setting('uji.donat')::uuid, 20, 20, privat.hari_ini_wib(), 5000, 4000 from s
union all
select s.id, current_setting('uji.keripik')::uuid, 30, 30, privat.hari_ini_wib() + 14, 12000, 9600 from s;
select set_config('uji.item_keripik', (select id::text from public.surat_titip_item
  where produk_id = current_setting('uji.keripik')::uuid), true);
set local role authenticated;

select pg_temp.sebagai('00000000-0000-0000-0000-000000003211');

-- (d) Produk yang masa titipnya habis wajib dihitung.
select throws_ok(
  $$ select public.catat_kunjungan(current_setting('uji.km')::uuid,
       jsonb_build_array(pg_temp.baris('uji.keripik', 12, 0)), null, null, null, null, null, gen_random_uuid()) $$,
  '22023', 'Masa titip Donat Kentang sudah habis. Hitung dan bawa pulang sisanya.',
  'produk dengan masa titip habis wajib dihitung'
);

-- (c) Barang yang masa titipnya habis tidak boleh ditinggal di rak.
select throws_ok(
  $$ select public.catat_kunjungan(current_setting('uji.km')::uuid,
       jsonb_build_array(pg_temp.baris('uji.donat', 5, 0)), null, null, null, null, null, gen_random_uuid()) $$,
  '22023', 'Donat Kentang: 20 barang sudah habis masa titipnya, bawa pulang.',
  'barang dengan masa titip habis wajib dibawa pulang'
);

-- (e) Minimal satu produk.
select throws_ok(
  $$ select public.catat_kunjungan(current_setting('uji.km')::uuid,
       '[]'::jsonb, null, null, null, null, null, gen_random_uuid()) $$,
  '22023', 'Pilih minimal satu produk yang dihitung.',
  'kunjungan tanpa produk ditolak'
);

-- (a) Hanya Donat dihitung: kembali 3 → laku 17.
select lives_ok(
  $$ select set_config('uji.n1', public.catat_kunjungan(current_setting('uji.km')::uuid,
       jsonb_build_array(pg_temp.baris('uji.donat', 0, 3)), null, null, null, null, null,
       gen_random_uuid())::text, true) $$,
  'kunjungan yang hanya menghitung Donat diterima'
);

select is(
  (select array_agg(distinct b.produk_id) from public.nota_baris b
     join public.nota_versi nv on nv.id = b.nota_versi_id
    where nv.nota_id = current_setting('uji.n1')::uuid),
  array[current_setting('uji.donat')::uuid],
  'nota kunjungan Donat hanya berisi Donat'
);

select is(
  (select sisa from public.surat_titip_item where id = current_setting('uji.item_keripik')::uuid),
  30,
  'Keripik yang tidak dihitung tetap 30 di rak'
);

-- (f) Donat masih di nota yang menunggu konfirmasi: Donat ditolak, Keripik boleh.
select throws_like(
  $$ select public.catat_kunjungan(current_setting('uji.km')::uuid,
       jsonb_build_array(pg_temp.baris('uji.donat', 0, 0)), null, null, null, null, null, gen_random_uuid()) $$,
  'Donat Kentang masih di nota NT-% yang menunggu konfirmasi toko.%',
  'produk yang masih di nota belum dikonfirmasi tidak bisa dihitung lagi'
);

-- (b) Keripik: 12 tetap di rak, 0 dibawa pulang → laku 18.
select lives_ok(
  $$ select set_config('uji.n2', public.catat_kunjungan(current_setting('uji.km')::uuid,
       jsonb_build_array(pg_temp.baris('uji.keripik', 12, 0)), null, null, null, null, null,
       gen_random_uuid())::text, true) $$,
  'Keripik boleh dihitung walau nota Donat belum dikonfirmasi'
);

select pg_temp.sebagai('00000000-0000-0000-0000-000000003212');
select public.konfirmasi_nota(current_setting('uji.n1')::uuid, 1);
select public.konfirmasi_nota(current_setting('uji.n2')::uuid, 1);

select is(
  (select sisa from public.surat_titip_item where id = current_setting('uji.item_keripik')::uuid),
  12,
  'setelah konfirmasi, 12 Keripik tetap di rak'
);

select is(
  (select total_tagihan from public.nota_versi where nota_id = current_setting('uji.n2')::uuid and versi = 1),
  172800::bigint,
  'nota Keripik: laku 18 × Rp9.600 = Rp172.800'
);

select is(
  (select total_tagihan from public.nota_versi where nota_id = current_setting('uji.n1')::uuid and versi = 1),
  68000::bigint,
  'nota Donat: laku 17 × Rp4.000 = Rp68.000'
);

-- Persen laku = laku ÷ barang selesai dihitung (uji akhir 18 Des). 12 Keripik yang masih di rak
-- tidak ikut dibagi: toko (17 + 18) ÷ (17 + 3 + 18) = 92%, Keripik 18 ÷ 18 = 100%.
select is(
  (select persen_laku from public.penilaian_toko(array['00000000-0000-0000-0000-000000003212'::uuid])),
  92,
  'persen laku toko tidak menghitung barang yang masih di rak'
);
select is(
  (select persen_laku from public.penilaian_produk(array[current_setting('uji.keripik')::uuid])),
  100,
  'persen laku Keripik: 18 dari 18 yang selesai dihitung'
);

select * from finish();
rollback;
