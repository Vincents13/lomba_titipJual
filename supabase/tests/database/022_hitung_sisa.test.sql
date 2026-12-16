-- Tes hitung sisa: contoh angka PRD, isi nota yang diterbitkan, larangan nota terbuka,
-- idempotensi, hak akses, validasi isian, dan notifikasi ke toko.
-- Jalankan: npx supabase test db
-- Pengantaran dengan tanggal dan harga tertentu ditulis langsung sebagai admin. Konfirmasi
-- nota (P4) disimulasikan dengan mengubah status nota dan sisa item secara langsung.

begin;

create extension if not exists pgtap with schema extensions;

select plan(48);

-- Bu Sri (UMKM), Dimas (toko terdaftar, pin -7.27, 112.75), Rina (UMKM lain, akun ketiga).
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000002201', 'sri22@contoh.test', '{"nama": "Bu Sri", "peran": "umkm"}'),
  ('00000000-0000-0000-0000-000000002202', 'dimas22@contoh.test', '{"nama": "Dimas", "peran": "toko"}'),
  ('00000000-0000-0000-0000-000000002203', 'rina22@contoh.test', '{"nama": "Rina", "peran": "umkm"}');

-- Pengantaran satu item dengan waktu dan harga tertentu (versi kontrak 1 kemitraan itu).
create function pg_temp.antar(
  p_kemitraan uuid, p_item uuid, p_produk uuid, p_pada timestamptz,
  p_jumlah integer, p_jual integer, p_setor integer
)
returns void
language sql
as $$
  with s as (
    insert into public.surat_titip (kemitraan_id, kontrak_id, diantar_pada, dibuat_oleh, id_permintaan)
    select k.id, kt.id, p_pada, k.umkm_id, gen_random_uuid()
      from public.kemitraan k join public.kontrak kt on kt.kemitraan_id = k.id and kt.versi = 1
     where k.id = p_kemitraan
    returning id
  )
  insert into public.surat_titip_item (id, surat_titip_id, produk_id, jumlah, sisa, kedaluwarsa, harga_jual, harga_setor)
  select p_item, s.id, p_produk, p_jumlah, p_jumlah, date '2027-03-01', p_jual, p_setor from s;
$$;

set local role authenticated;

-- Profil dan produk ----------------------------------------------------------------------------

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002203", "role": "authenticated"}', true);
select public.simpan_profil_umkm('Dapur Rina', 'kurang_1_tahun', 'kurang_5_juta', 'Gubeng', 'Surabaya');

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002202", "role": "authenticated"}', true);
select public.simpan_profil_toko('Kedai Dimas', 'kafe', 'Jl. Gubeng 12', 'Gubeng', 'Surabaya',
  '{camilan}', -7.27, 112.75);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002201", "role": "authenticated"}', true);
select public.simpan_profil_umkm('Dapur Bu Sri', '1_2_tahun', '5_25_juta', 'Rungkut', 'Surabaya');
select public.buat_produk('Keripik Tempe', 'camilan', 12000, 9600, 60, 6500);
select public.buat_produk('Rempeyek Kacang', 'camilan', 10000, 8000, 30, 5200);
select public.buat_produk('Kue Lapis', 'kue_basah', 5000, 4000, 2, 2500);
select set_config('uji.keripik', (select id::text from public.produk
  where umkm_id = '00000000-0000-0000-0000-000000002201' and nama = 'Keripik Tempe'), true);
select set_config('uji.rempeyek', (select id::text from public.produk
  where umkm_id = '00000000-0000-0000-0000-000000002201' and nama = 'Rempeyek Kacang'), true);
select set_config('uji.kue', (select id::text from public.produk
  where umkm_id = '00000000-0000-0000-0000-000000002201' and nama = 'Kue Lapis'), true);

-- Harga kesepakatan Keripik Tempe dan Rempeyek Kacang (harga item diatur langsung per pengantaran).
select set_config('uji.harga', jsonb_build_array(
  jsonb_build_object('produk_id', current_setting('uji.keripik'), 'harga_jual', 12000, 'harga_setor', 9600),
  jsonb_build_object('produk_id', current_setting('uji.rempeyek'), 'harga_jual', 10000, 'harga_setor', 8000))::text, true);

-- Kemitraan ------------------------------------------------------------------------------------

-- Toko terdaftar. Parameter: toko, item, jenis jatuh tempo, hari, tanggal, aturan retur, catatan, pesan.
select set_config('uji.km_dimas', public.ajukan_kemitraan('00000000-0000-0000-0000-000000002202',
  current_setting('uji.harga')::jsonb, 'h_plus', 7, null,
  'Barang rusak atau kedaluwarsa dikembalikan saat kunjungan.', null, null)::text, true);

-- Toko mandiri tanpa pin, satu per skenario. Parameter: nama, item, jenis jatuh tempo, hari,
-- tanggal, aturan retur, catatan, nama pemilik, no WA, alamat, lat, lng, catatan toko.
select set_config('uji.km_' || kode, public.catat_toko_mandiri('Warung ' || kode,
  current_setting('uji.harga')::jsonb, 'saat_kunjungan', null, null,
  'Barang rusak dikembalikan saat kunjungan.', null, null, null, null, null, null, null)::text, true)
  from (values ('a'), ('c'), ('d'), ('nol'), ('e'), ('t'), ('kosong')) as v(kode);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002202", "role": "authenticated"}', true);
select public.setujui_kontrak((select id from public.kontrak
  where kemitraan_id = current_setting('uji.km_dimas')::uuid and versi = 1));

-- Pengantaran (sebagai admin) ------------------------------------------------------------------
reset role;

-- a) dan b): 1 Des 30 bungkus @9.600.
select pg_temp.antar(current_setting('uji.km_a')::uuid, '00000000-0000-0000-0000-0000000022a1',
  current_setting('uji.keripik')::uuid, '2026-12-01 08:00+07', 30, 12000, 9600);
-- c) dan d): 8 Des 20 @10.000 dan 1 Des 30 @9.600. Id item 8 Des sengaja lebih kecil agar
-- urutan menurut tanggal antar teruji, bukan menurut id.
select pg_temp.antar(current_setting('uji.km_c')::uuid, '00000000-0000-0000-0000-0000000022c1',
  current_setting('uji.keripik')::uuid, '2026-12-08 08:00+07', 20, 12500, 10000);
select pg_temp.antar(current_setting('uji.km_c')::uuid, '00000000-0000-0000-0000-0000000022c2',
  current_setting('uji.keripik')::uuid, '2026-12-01 08:00+07', 30, 12000, 9600);
select pg_temp.antar(current_setting('uji.km_d')::uuid, '00000000-0000-0000-0000-0000000022d1',
  current_setting('uji.keripik')::uuid, '2026-12-08 08:00+07', 20, 12500, 10000);
select pg_temp.antar(current_setting('uji.km_d')::uuid, '00000000-0000-0000-0000-0000000022d2',
  current_setting('uji.keripik')::uuid, '2026-12-01 08:00+07', 30, 12000, 9600);
-- Dua produk di Kedai Dimas.
select pg_temp.antar(current_setting('uji.km_dimas')::uuid, '00000000-0000-0000-0000-0000000022e1',
  current_setting('uji.keripik')::uuid, '2026-12-02 08:00+07', 20, 12000, 9600);
select pg_temp.antar(current_setting('uji.km_dimas')::uuid, '00000000-0000-0000-0000-0000000022e2',
  current_setting('uji.rempeyek')::uuid, '2026-12-02 08:00+07', 15, 10000, 8000);
-- Nota Rp0.
select pg_temp.antar(current_setting('uji.km_nol')::uuid, '00000000-0000-0000-0000-0000000022f1',
  current_setting('uji.keripik')::uuid, '2026-12-03 08:00+07', 30, 12000, 9600);
-- Validasi isian: Keripik 10 dan Rempeyek 5.
select pg_temp.antar(current_setting('uji.km_e')::uuid, '00000000-0000-0000-0000-0000000022b1',
  current_setting('uji.keripik')::uuid, '2026-12-03 08:00+07', 10, 12000, 9600);
select pg_temp.antar(current_setting('uji.km_e')::uuid, '00000000-0000-0000-0000-0000000022b2',
  current_setting('uji.rempeyek')::uuid, '2026-12-03 08:00+07', 5, 10000, 8000);
-- Waktu antar sama: urutan menurut id item.
select pg_temp.antar(current_setting('uji.km_t')::uuid, '00000000-0000-0000-0000-000000002302',
  current_setting('uji.keripik')::uuid, '2026-12-05 10:00+07', 10, 12000, 9600);
select pg_temp.antar(current_setting('uji.km_t')::uuid, '00000000-0000-0000-0000-000000002301',
  current_setting('uji.keripik')::uuid, '2026-12-05 10:00+07', 10, 12000, 9600);

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002201", "role": "authenticated"}', true);
select set_config('uji.perm_a', gen_random_uuid()::text, true);

-- ---------------------------------------------------------------------------
-- a) 30 bungkus, sisa 8, retur 2 → terjual 20, Rp192.000
-- ---------------------------------------------------------------------------

select lives_ok(
  $$ select set_config('uji.nota_a', public.hitung_sisa(current_setting('uji.km_a')::uuid,
       jsonb_build_array(jsonb_build_object('produk_id', current_setting('uji.keripik'),
         'sisa_akhir', 8, 'retur', 2, 'ditarik', 0)),
       -7.30, 112.70, 20, '  Rak rapi.  ', current_setting('uji.perm_a')::uuid)::text, true) $$,
  'a) UMKM menghitung sisa dan menerbitkan nota'
);

select results_eq(
  $$ select n.nomor ~ '^NT-[0-9]{4,}$', n.status::text, n.versi_berlaku, n.total_tagihan::int,
            n.jatuh_tempo is null, n.dibuat_oleh::text, kt.versi, n.status_lokasi is null,
            n.lokasi is not null, n.catatan
       from public.nota n join public.kontrak kt on kt.id = n.kontrak_id
      where n.id = current_setting('uji.nota_a')::uuid $$,
  $$ values (true, 'menunggu_konfirmasi'::text, 1, 192000, true,
             '00000000-0000-0000-0000-000000002201'::text, 1, true, true, 'Rak rapi.'::text) $$,
  'a) nota NT-xxxx menunggu konfirmasi, Rp192.000, jatuh tempo kosong, tanpa pin → status lokasi kosong'
);

select results_eq(
  $$ select versi, total_tagihan::int, dibuat_oleh::text
       from public.nota_versi where nota_id = current_setting('uji.nota_a')::uuid $$,
  $$ values (1, 192000, '00000000-0000-0000-0000-000000002201'::text) $$,
  'a) nota_versi 1 dibuat UMKM dengan total yang sama'
);

select results_eq(
  $$ select i.produk_id::text, i.sisa_akhir, i.retur, i.ditarik
       from public.nota_input i join public.nota_versi v on v.id = i.nota_versi_id
      where v.nota_id = current_setting('uji.nota_a')::uuid $$,
  $$ values (current_setting('uji.keripik'), 8, 2, 0) $$,
  'a) nota_input menyimpan isian per produk'
);

select results_eq(
  $$ select b.surat_titip_item_id::text, b.sisa_awal, b.retur, b.ditarik, b.laku, b.sisa_akhir,
            b.harga_jual, b.harga_setor, b.subtotal::int
       from public.nota_baris b join public.nota_versi v on v.id = b.nota_versi_id
      where v.nota_id = current_setting('uji.nota_a')::uuid $$,
  $$ values ('00000000-0000-0000-0000-0000000022a1'::text, 30, 2, 0, 20, 8, 12000, 9600, 192000) $$,
  'a) nota_baris: retur 2, laku 20, sisa 8 dengan harga terkunci item'
);

select results_eq(
  $$ select jenis::text, versi, pelaku_id::text, via_tautan
       from public.nota_peristiwa where nota_id = current_setting('uji.nota_a')::uuid $$,
  $$ values ('terbit'::text, 1, '00000000-0000-0000-0000-000000002201'::text, false) $$,
  'a) peristiwa terbit versi 1 oleh UMKM'
);

select is(
  (select sisa from public.surat_titip_item where id = '00000000-0000-0000-0000-0000000022a1'),
  30, 'a) sisa item pengantaran tidak berubah sebelum konfirmasi'
);

-- Idempoten dan larangan nota terbuka ----------------------------------------------------------

select is(
  public.hitung_sisa(current_setting('uji.km_a')::uuid,
    jsonb_build_array(jsonb_build_object('produk_id', current_setting('uji.keripik'),
      'sisa_akhir', 8, 'retur', 2, 'ditarik', 0)),
    null, null, null, null, current_setting('uji.perm_a')::uuid)::text,
  current_setting('uji.nota_a'),
  'id_permintaan yang sama mengembalikan nota lama'
);

select is(
  (select count(*)::int from public.nota where kemitraan_id = current_setting('uji.km_a')::uuid),
  1, 'pengiriman ulang tidak membuat nota baru'
);

select throws_like(
  $$ select public.hitung_sisa(current_setting('uji.km_a')::uuid,
       jsonb_build_array(jsonb_build_object('produk_id', current_setting('uji.keripik'),
         'sisa_akhir', 5, 'retur', 0, 'ditarik', 0)),
       null, null, null, null, gen_random_uuid()) $$,
  'Nota NT-% masih menunggu konfirmasi toko.%',
  'hitung sisa kedua ditolak selama nota pertama menunggu konfirmasi'
);

select throws_ok(
  $$ select public.hitung_sisa(current_setting('uji.km_c')::uuid,
       jsonb_build_array(jsonb_build_object('produk_id', current_setting('uji.keripik'),
         'sisa_akhir', 12, 'retur', 3, 'ditarik', 0)),
       null, null, null, null, current_setting('uji.perm_a')::uuid) $$,
  '23505', 'Kode permintaan sudah dipakai. Muat ulang halaman.',
  'id_permintaan yang sama untuk kemitraan lain ditolak'
);

-- ---------------------------------------------------------------------------
-- b) Kunjungan kedua: sisa 8 + isi ulang 10, sisa akhir 5 → terjual 13, Rp124.800
-- ---------------------------------------------------------------------------

-- Simulasi konfirmasi nota a (P4): status belum dibayar, sisa item = sisa akhir baris.
reset role;
update public.nota set status = 'belum_dibayar' where id = current_setting('uji.nota_a')::uuid;
update public.surat_titip_item set sisa = 8 where id = '00000000-0000-0000-0000-0000000022a1';
select pg_temp.antar(current_setting('uji.km_a')::uuid, '00000000-0000-0000-0000-0000000022a2',
  current_setting('uji.keripik')::uuid, '2026-12-04 09:00+07', 10, 12000, 9600);
set local role authenticated;

select lives_ok(
  $$ select set_config('uji.nota_b', public.hitung_sisa(current_setting('uji.km_a')::uuid,
       jsonb_build_array(jsonb_build_object('produk_id', current_setting('uji.keripik'),
         'sisa_akhir', 5, 'retur', 0, 'ditarik', 0)),
       null, null, null, null, gen_random_uuid())::text, true) $$,
  'b) hitung sisa kedua boleh setelah nota pertama dikonfirmasi'
);

select results_eq(
  $$ select b.surat_titip_item_id::text, b.sisa_awal, b.retur, b.ditarik, b.laku, b.sisa_akhir, b.subtotal::int
       from public.nota_baris b join public.nota_versi v on v.id = b.nota_versi_id
      where v.nota_id = current_setting('uji.nota_b')::uuid
      order by b.surat_titip_item_id $$,
  $$ values ('00000000-0000-0000-0000-0000000022a1'::text, 8, 0, 0, 8, 0, 76800),
            ('00000000-0000-0000-0000-0000000022a2'::text, 10, 0, 0, 5, 5, 48000) $$,
  'b) sisa 5 dari isi ulang; sisa lama 8 terjual'
);

select is(
  (select total_tagihan::int from public.nota where id = current_setting('uji.nota_b')::uuid),
  124800, 'b) nota Rp124.800'
);

select isnt(
  (select nomor from public.nota where id = current_setting('uji.nota_b')::uuid),
  (select nomor from public.nota where id = current_setting('uji.nota_a')::uuid),
  'b) nota kedua mendapat nomor baru'
);

-- ---------------------------------------------------------------------------
-- c) 1 Des 30 @9.600 dan 8 Des 20 @10.000; sisa 12, retur 3 → Rp339.200
-- ---------------------------------------------------------------------------

select lives_ok(
  $$ select set_config('uji.nota_c', public.hitung_sisa(current_setting('uji.km_c')::uuid,
       jsonb_build_array(jsonb_build_object('produk_id', current_setting('uji.keripik'),
         'sisa_akhir', 12, 'retur', 3, 'ditarik', 0)),
       null, null, null, null, gen_random_uuid())::text, true) $$,
  'c) hitung sisa dua pengantaran berbeda harga'
);

select results_eq(
  $$ select b.surat_titip_item_id::text, b.sisa_awal, b.retur, b.ditarik, b.laku, b.sisa_akhir, b.subtotal::int
       from public.nota_baris b join public.nota_versi v on v.id = b.nota_versi_id
      where v.nota_id = current_setting('uji.nota_c')::uuid
      order by b.surat_titip_item_id $$,
  $$ values ('00000000-0000-0000-0000-0000000022c1'::text, 20, 0, 0, 8, 12, 80000),
            ('00000000-0000-0000-0000-0000000022c2'::text, 30, 3, 0, 27, 0, 259200) $$,
  'c) 8 Des: sisa 12, laku 8 (Rp80.000); 1 Des: retur 3, laku 27 (Rp259.200)'
);

select is(
  (select total_tagihan::int from public.nota where id = current_setting('uji.nota_c')::uuid),
  339200, 'c) nota Rp339.200'
);

select results_eq(
  $$ select sisa from public.surat_titip_item
      where id in ('00000000-0000-0000-0000-0000000022c1', '00000000-0000-0000-0000-0000000022c2')
      order by id $$,
  $$ values (20), (30) $$,
  'c) sisa item pengantaran tidak berubah'
);

-- ---------------------------------------------------------------------------
-- d) Pengantaran sama; sisa 10, ditarik 5 → Rp340.000
-- ---------------------------------------------------------------------------

select lives_ok(
  $$ select set_config('uji.nota_d', public.hitung_sisa(current_setting('uji.km_d')::uuid,
       jsonb_build_array(jsonb_build_object('produk_id', current_setting('uji.keripik'),
         'sisa_akhir', 10, 'retur', 0, 'ditarik', 5)),
       null, null, null, null, gen_random_uuid())::text, true) $$,
  'd) hitung sisa dengan barang ditarik'
);

select results_eq(
  $$ select b.surat_titip_item_id::text, b.sisa_awal, b.retur, b.ditarik, b.laku, b.sisa_akhir, b.subtotal::int
       from public.nota_baris b join public.nota_versi v on v.id = b.nota_versi_id
      where v.nota_id = current_setting('uji.nota_d')::uuid
      order by b.surat_titip_item_id $$,
  $$ values ('00000000-0000-0000-0000-0000000022d1'::text, 20, 0, 0, 10, 10, 100000),
            ('00000000-0000-0000-0000-0000000022d2'::text, 30, 0, 5, 25, 0, 240000) $$,
  'd) 1 Des: ditarik 5, laku 25 (Rp240.000); 8 Des: laku 10 (Rp100.000)'
);

select is(
  (select total_tagihan::int from public.nota where id = current_setting('uji.nota_d')::uuid),
  340000, 'd) nota Rp340.000'
);

-- ---------------------------------------------------------------------------
-- Dua produk di toko terdaftar, notifikasi ke toko
-- ---------------------------------------------------------------------------

select lives_ok(
  $$ select set_config('uji.nota_2p', public.hitung_sisa(current_setting('uji.km_dimas')::uuid,
       jsonb_build_array(
         jsonb_build_object('produk_id', current_setting('uji.rempeyek'), 'sisa_akhir', 3, 'retur', 2, 'ditarik', 0),
         jsonb_build_object('produk_id', current_setting('uji.keripik'), 'sisa_akhir', 5, 'retur', 0, 'ditarik', 0)),
       -7.27, 112.75, 20, null, gen_random_uuid())::text, true) $$,
  'nota dua produk dalam satu kunjungan'
);

select results_eq(
  $$ select b.surat_titip_item_id::text, b.sisa_awal, b.retur, b.ditarik, b.laku, b.sisa_akhir, b.subtotal::int
       from public.nota_baris b join public.nota_versi v on v.id = b.nota_versi_id
      where v.nota_id = current_setting('uji.nota_2p')::uuid
      order by b.surat_titip_item_id $$,
  $$ values ('00000000-0000-0000-0000-0000000022e1'::text, 20, 0, 0, 15, 5, 144000),
            ('00000000-0000-0000-0000-0000000022e2'::text, 15, 2, 0, 10, 3, 80000) $$,
  'dua produk: Keripik laku 15 (Rp144.000), Rempeyek retur 2 laku 10 (Rp80.000)'
);

select results_eq(
  $$ select total_tagihan::int, status_lokasi::text, (select count(*)::int from public.nota_input i
            join public.nota_versi v on v.id = i.nota_versi_id where v.nota_id = n.id)
       from public.nota n where n.id = current_setting('uji.nota_2p')::uuid $$,
  $$ values (224000, 'sesuai'::text, 2) $$,
  'dua produk: Rp224.000, dua baris isian, kunjungan di pin toko → sesuai'
);

-- ---------------------------------------------------------------------------
-- Nota Rp0 tetap terbit
-- ---------------------------------------------------------------------------

select lives_ok(
  $$ select set_config('uji.nota_nol', public.hitung_sisa(current_setting('uji.km_nol')::uuid,
       jsonb_build_array(jsonb_build_object('produk_id', current_setting('uji.keripik'),
         'sisa_akhir', 25, 'retur', 3, 'ditarik', 2)),
       null, null, null, null, gen_random_uuid())::text, true) $$,
  'hitung sisa tanpa barang laku tetap menerbitkan nota'
);

select results_eq(
  $$ select n.status::text, n.total_tagihan::int, b.sisa_awal, b.retur, b.ditarik, b.laku, b.sisa_akhir
       from public.nota n join public.nota_versi v on v.nota_id = n.id
       join public.nota_baris b on b.nota_versi_id = v.id
      where n.id = current_setting('uji.nota_nol')::uuid $$,
  $$ values ('menunggu_konfirmasi'::text, 0, 30, 3, 2, 0, 25) $$,
  'nota Rp0: retur dan ditarik tetap tercatat'
);

-- ---------------------------------------------------------------------------
-- Waktu antar sama: urutan menurut id item (sama dengan lib/nota)
-- ---------------------------------------------------------------------------

select lives_ok(
  $$ select set_config('uji.nota_t', public.hitung_sisa(current_setting('uji.km_t')::uuid,
       jsonb_build_array(jsonb_build_object('produk_id', current_setting('uji.keripik'),
         'sisa_akhir', 5, 'retur', 0, 'ditarik', 0)),
       null, null, null, null, gen_random_uuid())::text, true) $$,
  'hitung sisa dua pengantaran dengan waktu antar sama'
);

select results_eq(
  $$ select b.surat_titip_item_id::text, b.laku, b.sisa_akhir
       from public.nota_baris b join public.nota_versi v on v.id = b.nota_versi_id
      where v.nota_id = current_setting('uji.nota_t')::uuid
      order by b.surat_titip_item_id $$,
  $$ values ('00000000-0000-0000-0000-000000002301'::text, 10, 0),
            ('00000000-0000-0000-0000-000000002302'::text, 5, 5) $$,
  'waktu sama: id lebih besar dianggap lebih baru dan menyimpan sisa akhir'
);

-- ---------------------------------------------------------------------------
-- Validasi isian (rak: Keripik 10, Rempeyek 5)
-- ---------------------------------------------------------------------------

select throws_ok(
  $$ select public.hitung_sisa(current_setting('uji.km_e')::uuid,
       jsonb_build_array(jsonb_build_object('produk_id', current_setting('uji.keripik'),
         'sisa_akhir', 8, 'retur', 2, 'ditarik', 1)),
       null, null, null, null, gen_random_uuid()) $$,
  '22023', 'Keripik Tempe: sisa akhir, retur, dan ditarik (11) melebihi barang di rak (10).',
  'keputusan 16 Des: produk lain boleh tidak dihitung; isian lolos sampai pemeriksaan jumlah'
);

select throws_ok(
  $$ select public.hitung_sisa(current_setting('uji.km_e')::uuid,
       jsonb_build_array(
         jsonb_build_object('produk_id', current_setting('uji.keripik'), 'sisa_akhir', 5, 'retur', 0, 'ditarik', 0),
         jsonb_build_object('produk_id', current_setting('uji.rempeyek'), 'sisa_akhir', 5, 'retur', 0, 'ditarik', 0),
         jsonb_build_object('produk_id', current_setting('uji.kue'), 'sisa_akhir', 0, 'retur', 0, 'ditarik', 0)),
       null, null, null, null, gen_random_uuid()) $$,
  '22023', 'Ada produk yang tidak punya barang di rak toko ini.',
  'produk tanpa barang di rak ditolak'
);

select throws_ok(
  $$ select public.hitung_sisa(current_setting('uji.km_e')::uuid,
       jsonb_build_array(
         jsonb_build_object('produk_id', current_setting('uji.keripik'), 'sisa_akhir', 8, 'retur', 2, 'ditarik', 1),
         jsonb_build_object('produk_id', current_setting('uji.rempeyek'), 'sisa_akhir', 5, 'retur', 0, 'ditarik', 0)),
       null, null, null, null, gen_random_uuid()) $$,
  '22023', 'Keripik Tempe: sisa akhir, retur, dan ditarik (11) melebihi barang di rak (10).',
  'isian melebihi barang di rak ditolak'
);

select throws_ok(
  $$ select public.hitung_sisa(current_setting('uji.km_e')::uuid,
       jsonb_build_array(
         jsonb_build_object('produk_id', current_setting('uji.keripik'), 'sisa_akhir', 5, 'retur', -1, 'ditarik', 0),
         jsonb_build_object('produk_id', current_setting('uji.rempeyek'), 'sisa_akhir', 5, 'retur', 0, 'ditarik', 0)),
       null, null, null, null, gen_random_uuid()) $$,
  '22023', 'Sisa akhir, retur, dan ditarik harus bilangan bulat 0 atau lebih.',
  'angka negatif ditolak'
);

select throws_ok(
  $$ select public.hitung_sisa(current_setting('uji.km_e')::uuid,
       jsonb_build_array(
         jsonb_build_object('produk_id', current_setting('uji.keripik'), 'sisa_akhir', 2.5, 'retur', 0, 'ditarik', 0),
         jsonb_build_object('produk_id', current_setting('uji.rempeyek'), 'sisa_akhir', 5, 'retur', 0, 'ditarik', 0)),
       null, null, null, null, gen_random_uuid()) $$,
  '22023', 'Sisa akhir, retur, dan ditarik harus bilangan bulat 0 atau lebih.',
  'angka pecahan ditolak'
);

select throws_ok(
  $$ select public.hitung_sisa(current_setting('uji.km_e')::uuid,
       jsonb_build_array(
         jsonb_build_object('produk_id', current_setting('uji.keripik'), 'sisa_akhir', 5, 'retur', 0, 'ditarik', 0),
         jsonb_build_object('produk_id', current_setting('uji.keripik'), 'sisa_akhir', 1, 'retur', 0, 'ditarik', 0),
         jsonb_build_object('produk_id', current_setting('uji.rempeyek'), 'sisa_akhir', 5, 'retur', 0, 'ditarik', 0)),
       null, null, null, null, gen_random_uuid()) $$,
  '22023', 'Ada produk yang tercantum lebih dari sekali.',
  'produk dobel ditolak'
);

select throws_ok(
  $$ select public.hitung_sisa(current_setting('uji.km_e')::uuid,
       jsonb_build_array(jsonb_build_object('produk_id', 'bukan-uuid', 'sisa_akhir', 'lima',
         'retur', 0, 'ditarik', 0)),
       null, null, null, null, gen_random_uuid()) $$,
  '22023', 'Isian hitung sisa tidak valid. Periksa produk, sisa akhir, retur, dan ditarik.',
  'isian yang tidak bisa dibaca ditolak dengan pesan berbahasa Indonesia'
);

select is(
  (select count(*)::int from public.nota where kemitraan_id = current_setting('uji.km_e')::uuid),
  0, 'hitung sisa yang gagal tidak meninggalkan nota'
);

select throws_ok(
  $$ select public.hitung_sisa(current_setting('uji.km_kosong')::uuid, '[]'::jsonb,
       null, null, null, null, gen_random_uuid()) $$,
  'P0001', 'Belum ada barang di rak toko ini untuk dihitung.',
  'kemitraan tanpa barang di rak ditolak'
);

reset role;
update public.kemitraan set status = 'berakhir' where id = current_setting('uji.km_kosong')::uuid;
set local role authenticated;

select throws_ok(
  $$ select public.hitung_sisa(current_setting('uji.km_kosong')::uuid, '[]'::jsonb,
       null, null, null, null, gen_random_uuid()) $$,
  'P0001', 'Hitung sisa hanya bisa dilakukan untuk kemitraan yang aktif.',
  'kemitraan yang tidak aktif ditolak'
);

-- ---------------------------------------------------------------------------
-- Notifikasi (dibaca sebagai admin)
-- ---------------------------------------------------------------------------

reset role;

select results_eq(
  $$ select penerima_id::text, judul, tautan,
            isi like '%Dapur Bu Sri%' and isi like '%Rp224.000%'
              and isi like '%' || (select nomor from public.nota where id = current_setting('uji.nota_2p')::uuid) || '%'
       from public.notifikasi where jenis = 'nota_terbit'
        -- Hanya penerima dari tes ini (2201-2203); notifikasi data lain di database diabaikan.
        and penerima_id::text like '00000000-0000-0000-0000-0000000022%' $$,
  $$ values ('00000000-0000-0000-0000-000000002202'::text, 'Kunjungan perlu dikonfirmasi'::text,
             '/toko/nota/' || current_setting('uji.nota_2p'), true) $$,
  'hanya toko terdaftar yang menerima nota_terbit, dengan nama usaha, nomor, total, dan tautan /toko/nota/<id>'
);

-- ---------------------------------------------------------------------------
-- Hak akses
-- ---------------------------------------------------------------------------

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002202", "role": "authenticated"}', true);

select throws_ok(
  $$ select public.hitung_sisa(current_setting('uji.km_dimas')::uuid, '[]'::jsonb,
       null, null, null, null, gen_random_uuid()) $$,
  '42501', 'Hanya akun UMKM yang dapat menghitung sisa.',
  'toko tidak bisa menghitung sisa'
);

select is(
  (select count(*)::int from public.nota),
  1, 'toko membaca nota di tokonya sendiri saja'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002203", "role": "authenticated"}', true);

select throws_ok(
  $$ select public.hitung_sisa(current_setting('uji.km_e')::uuid,
       jsonb_build_array(
         jsonb_build_object('produk_id', current_setting('uji.keripik'), 'sisa_akhir', 5, 'retur', 0, 'ditarik', 0),
         jsonb_build_object('produk_id', current_setting('uji.rempeyek'), 'sisa_akhir', 5, 'retur', 0, 'ditarik', 0)),
       null, null, null, null, gen_random_uuid()) $$,
  '42501', 'Kemitraan tidak ditemukan.',
  'akun ketiga tidak bisa menghitung sisa kemitraan orang lain'
);

select throws_ok(
  $$ select public.hitung_sisa(current_setting('uji.km_a')::uuid, '[]'::jsonb,
       null, null, null, null, current_setting('uji.perm_a')::uuid) $$,
  '23505', 'Kode permintaan sudah dipakai. Muat ulang halaman.',
  'id_permintaan milik orang lain ditolak tanpa membocorkan notanya'
);

select is(
  (select count(*)::int from public.nota), 0, 'akun ketiga tidak dapat membaca nota'
);

select is(
  (select count(*)::int from public.nota_baris), 0, 'akun ketiga tidak dapat membaca baris nota'
);

select is(
  (select count(*)::int from public.nota_peristiwa), 0, 'akun ketiga tidak dapat membaca riwayat nota'
);

reset role;
set local role anon;
select throws_ok(
  $$ select public.hitung_sisa(gen_random_uuid(), '[]'::jsonb, null, null, null, null, gen_random_uuid()) $$,
  '42501', null,
  'pengunjung tanpa login tidak bisa memanggil hitung_sisa'
);
reset role;

select * from finish();
rollback;
