-- Tes konfirmasi, sanggah, dan revisi nota: alur PRD antar → hitung → sanggah → revisi →
-- konfirmasi, stok hanya berubah saat konfirmasi, jatuh tempo, nota Rp0, versi basi, transisi
-- tidak sah, hak akses, syarat reputasi, dan notifikasi.
-- Jalankan: npx supabase test db
-- Pengantaran ditulis langsung sebagai admin; tanggal terbit diatur lewat nota.dihitung_pada.

begin;

create extension if not exists pgtap with schema extensions;

select plan(49);

-- Bu Sri (UMKM), Dimas (toko, H+7), Kedai Nol (toko, bayar saat kunjungan), Rina (akun ketiga).
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000002311', 'sri23@contoh.test', '{"nama": "Bu Sri", "peran": "umkm"}'),
  ('00000000-0000-0000-0000-000000002312', 'dimas23@contoh.test', '{"nama": "Dimas", "peran": "toko"}'),
  ('00000000-0000-0000-0000-000000002313', 'nol23@contoh.test', '{"nama": "Pak Nol", "peran": "toko"}'),
  ('00000000-0000-0000-0000-000000002314', 'rina23@contoh.test', '{"nama": "Rina", "peran": "umkm"}');

select set_config('uji.hari_ini', ((now() at time zone 'Asia/Jakarta')::date)::text, true);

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

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002312", "role": "authenticated"}', true);
select public.simpan_profil_toko('Kedai Dimas', 'kafe', 'Jl. Gubeng 12', 'Gubeng', 'Surabaya',
  '{camilan}', -7.27, 112.75);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002313", "role": "authenticated"}', true);
select public.simpan_profil_toko('Kedai Nol', 'warung', 'Jl. Nol 1', 'Gubeng', 'Surabaya',
  '{camilan}', -7.28, 112.76);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002311", "role": "authenticated"}', true);
select public.simpan_profil_umkm('Dapur Bu Sri', '1_2_tahun', '5_25_juta', 'Rungkut', 'Surabaya');
select public.buat_produk('Keripik Tempe', 'camilan', 12000, 9600, 60, 6500);
select public.buat_produk('Rempeyek Kacang', 'camilan', 10000, 8000, 30, 5200);
select set_config('uji.keripik', (select id::text from public.produk
  where umkm_id = '00000000-0000-0000-0000-000000002311' and nama = 'Keripik Tempe'), true);
select set_config('uji.rempeyek', (select id::text from public.produk
  where umkm_id = '00000000-0000-0000-0000-000000002311' and nama = 'Rempeyek Kacang'), true);
select set_config('uji.harga', jsonb_build_array(
  jsonb_build_object('produk_id', current_setting('uji.keripik'), 'harga_jual', 12000, 'harga_setor', 9600),
  jsonb_build_object('produk_id', current_setting('uji.rempeyek'), 'harga_jual', 10000, 'harga_setor', 8000))::text, true);

-- Parameter: toko, item, jenis jatuh tempo, hari, tanggal, aturan retur, catatan, pesan.
select set_config('uji.km1', public.ajukan_kemitraan('00000000-0000-0000-0000-000000002312',
  current_setting('uji.harga')::jsonb, 'h_plus', 7, null,
  'Barang rusak atau kedaluwarsa dikembalikan saat kunjungan.', null, null)::text, true);
select set_config('uji.km2', public.ajukan_kemitraan('00000000-0000-0000-0000-000000002313',
  current_setting('uji.harga')::jsonb, 'saat_kunjungan', null, null,
  'Barang rusak atau kedaluwarsa dikembalikan saat kunjungan.', null, null)::text, true);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002312", "role": "authenticated"}', true);
select public.setujui_kontrak((select id from public.kontrak
  where kemitraan_id = current_setting('uji.km1')::uuid and versi = 1));
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002313", "role": "authenticated"}', true);
select public.setujui_kontrak((select id from public.kontrak
  where kemitraan_id = current_setting('uji.km2')::uuid and versi = 1));

-- Antar (sebagai admin): Keripik 30 @9.600 (1 Des) dan Rempeyek 20 @8.000 (2 Des) ke Kedai Dimas;
-- Keripik 10 ke Kedai Nol.
reset role;
select pg_temp.antar(current_setting('uji.km1')::uuid, '00000000-0000-0000-0000-0000000023a1',
  current_setting('uji.keripik')::uuid, '2026-12-01 08:00+07', 30, 12000, 9600);
select pg_temp.antar(current_setting('uji.km1')::uuid, '00000000-0000-0000-0000-0000000023b1',
  current_setting('uji.rempeyek')::uuid, '2026-12-02 08:00+07', 20, 10000, 8000);
select pg_temp.antar(current_setting('uji.km2')::uuid, '00000000-0000-0000-0000-0000000023d1',
  current_setting('uji.keripik')::uuid, '2026-12-02 08:00+07', 10, 12000, 9600);

-- Hitung sisa N1 (Rp272.000): Keripik sisa 8 retur 2, Rempeyek sisa 10.
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002311", "role": "authenticated"}', true);
select set_config('uji.n1', public.hitung_sisa(current_setting('uji.km1')::uuid,
  jsonb_build_array(
    jsonb_build_object('produk_id', current_setting('uji.keripik'), 'sisa_akhir', 8, 'retur', 2, 'ditarik', 0),
    jsonb_build_object('produk_id', current_setting('uji.rempeyek'), 'sisa_akhir', 10, 'retur', 0, 'ditarik', 0)),
  null, null, null, null, gen_random_uuid())::text, true);
select set_config('uji.nomor1', (select nomor from public.nota where id = current_setting('uji.n1')::uuid), true);

-- Nota terbit 3 hari lalu; sesudah hitung sisa Bu Sri mengantar Keripik 10 lagi (9 Des).
reset role;
update public.nota set dihitung_pada = now() - interval '3 days' where id = current_setting('uji.n1')::uuid;
select pg_temp.antar(current_setting('uji.km1')::uuid, '00000000-0000-0000-0000-0000000023c1',
  current_setting('uji.keripik')::uuid, '2026-12-09 08:00+07', 10, 12000, 9600);
set local role authenticated;

-- ---------------------------------------------------------------------------
-- UMKM tidak bisa menanggapi notanya sendiri
-- ---------------------------------------------------------------------------

select throws_ok(
  $$ select public.konfirmasi_nota(current_setting('uji.n1')::uuid, 1) $$,
  '42501', 'Hanya toko pada nota ini yang dapat mengonfirmasi hitungan.',
  'UMKM tidak bisa mengonfirmasi nota sendiri'
);

select throws_ok(
  $$ select public.sanggah_nota(current_setting('uji.n1')::uuid, 1, 'Salah hitung.') $$,
  '42501', 'Hanya toko pada nota ini yang dapat menyanggah hitungan.',
  'UMKM tidak bisa menyanggah nota sendiri'
);

-- ---------------------------------------------------------------------------
-- Toko menyanggah
-- ---------------------------------------------------------------------------

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002312", "role": "authenticated"}', true);

select throws_ok(
  $$ select public.revisi_hitung_sisa(current_setting('uji.n1')::uuid, 1, '[]'::jsonb, 'Revisi.') $$,
  '42501', 'Hanya UMKM pada nota ini yang dapat merevisi hitungan.',
  'toko tidak bisa merevisi hitungan'
);

select throws_ok(
  $$ select public.sanggah_nota(current_setting('uji.n1')::uuid, 1, '   ') $$,
  '22023', 'Tulis alasan ketidaksesuaian, paling panjang 500 huruf.',
  'sanggah tanpa alasan ditolak'
);

select lives_ok(
  $$ select public.sanggah_nota(current_setting('uji.n1')::uuid, 1, 'Keripik sisa 9, bukan 8.') $$,
  'toko menyanggah hitungan dengan alasan'
);

select results_eq(
  $$ select status::text, versi_berlaku from public.nota where id = current_setting('uji.n1')::uuid $$,
  $$ values ('disanggah'::text, 1) $$,
  'nota berstatus disanggah, versi tetap 1'
);

select throws_ok(
  $$ select public.konfirmasi_nota(current_setting('uji.n1')::uuid, 1) $$,
  'P0001', 'Nota ini sedang disanggah dan menunggu revisi UMKM.',
  'nota yang disanggah tidak bisa dikonfirmasi sebelum direvisi'
);

-- ---------------------------------------------------------------------------
-- UMKM merevisi
-- ---------------------------------------------------------------------------

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002311", "role": "authenticated"}', true);
select set_config('uji.isi_v2', jsonb_build_array(
  jsonb_build_object('produk_id', current_setting('uji.keripik'), 'sisa_akhir', 9, 'retur', 2, 'ditarik', 0),
  jsonb_build_object('produk_id', current_setting('uji.rempeyek'), 'sisa_akhir', 10, 'retur', 0, 'ditarik', 0))::text, true);

select throws_ok(
  $$ select public.revisi_hitung_sisa(current_setting('uji.n1')::uuid, 1,
       current_setting('uji.isi_v2')::jsonb, '') $$,
  '22023', 'Tulis alasan revisi, paling panjang 500 huruf.',
  'revisi tanpa alasan ditolak'
);

select throws_ok(
  $$ select public.revisi_hitung_sisa(current_setting('uji.n1')::uuid, 1,
       jsonb_build_array(
         jsonb_build_object('produk_id', current_setting('uji.keripik'), 'sisa_akhir', 35, 'retur', 2, 'ditarik', 0),
         jsonb_build_object('produk_id', current_setting('uji.rempeyek'), 'sisa_akhir', 10, 'retur', 0, 'ditarik', 0)),
       'Coba ikutkan antaran 9 Des.') $$,
  '22023', 'Keripik Tempe: sisa akhir, retur, dan ditarik (37) melebihi barang di rak (30).',
  'revisi hanya memakai item hitungan awal; pengantaran sesudah hitung sisa tidak ikut'
);

select is(
  public.revisi_hitung_sisa(current_setting('uji.n1')::uuid, 1,
    current_setting('uji.isi_v2')::jsonb, 'Hitung ulang: keripik sisa 9.'),
  2, 'UMKM merevisi menjadi versi 2'
);

select throws_ok(
  $$ select public.revisi_hitung_sisa(current_setting('uji.n1')::uuid, 1,
       current_setting('uji.isi_v2')::jsonb, 'Klik dua kali.') $$,
  'P0001', 'Nota ini baru saja direvisi. Periksa hitungan terbaru.',
  'revisi dari versi basi ditolak (klik dua kali)'
);

select results_eq(
  $$ select nomor, versi_berlaku, total_tagihan::int, status::text
       from public.nota where id = current_setting('uji.n1')::uuid $$,
  $$ values (current_setting('uji.nomor1'), 2, 262400, 'menunggu_konfirmasi'::text) $$,
  'nomor tetap, versi 2 berlaku (Rp262.400), kembali menunggu konfirmasi'
);

select results_eq(
  $$ select versi, total_tagihan::int, coalesce(alasan_revisi, '-'), dibuat_oleh::text
       from public.nota_versi where nota_id = current_setting('uji.n1')::uuid order by versi $$,
  $$ values (1, 272000, '-'::text, '00000000-0000-0000-0000-000000002311'::text),
            (2, 262400, 'Hitung ulang: keripik sisa 9.'::text, '00000000-0000-0000-0000-000000002311'::text) $$,
  'riwayat versi: alasan revisi dan pembuatnya (UMKM) tercatat'
);

select results_eq(
  $$ select b.surat_titip_item_id::text, b.sisa_awal, b.retur, b.ditarik, b.laku, b.sisa_akhir, b.subtotal::int
       from public.nota_baris b join public.nota_versi v on v.id = b.nota_versi_id
      where v.nota_id = current_setting('uji.n1')::uuid and v.versi = 2
      order by b.surat_titip_item_id $$,
  $$ values ('00000000-0000-0000-0000-0000000023a1'::text, 30, 2, 0, 19, 9, 182400),
            ('00000000-0000-0000-0000-0000000023b1'::text, 20, 0, 0, 10, 10, 80000) $$,
  'baris versi 2 hanya berisi item hitungan awal'
);

select results_eq(
  $$ select sisa from public.surat_titip_item
      where id in ('00000000-0000-0000-0000-0000000023a1', '00000000-0000-0000-0000-0000000023b1',
                   '00000000-0000-0000-0000-0000000023c1') order by id $$,
  $$ values (30), (20), (10) $$,
  'sanggah dan revisi tidak mengubah stok'
);

-- ---------------------------------------------------------------------------
-- Toko mengonfirmasi versi 2
-- ---------------------------------------------------------------------------

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002312", "role": "authenticated"}', true);

select throws_ok(
  $$ select public.konfirmasi_nota(current_setting('uji.n1')::uuid, 1) $$,
  'P0001', 'Nota ini baru saja direvisi. Periksa hitungan terbaru.',
  'konfirmasi versi basi ditolak'
);

select throws_ok(
  $$ select public.sanggah_nota(current_setting('uji.n1')::uuid, 1, 'Masih salah.') $$,
  'P0001', 'Nota ini baru saja direvisi. Periksa hitungan terbaru.',
  'sanggah versi basi ditolak'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002313", "role": "authenticated"}', true);
select throws_ok(
  $$ select public.konfirmasi_nota(current_setting('uji.n1')::uuid, 2) $$,
  '42501', 'Nota tidak ditemukan.',
  'toko lain tidak bisa mengonfirmasi nota yang bukan miliknya'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002312", "role": "authenticated"}', true);
select lives_ok(
  $$ select public.konfirmasi_nota(current_setting('uji.n1')::uuid, 2) $$,
  'toko mengonfirmasi versi terbaru'
);

select results_eq(
  $$ select nomor, status::text, dikonfirmasi_pada is not null, jatuh_tempo, lunas_pada is null
       from public.nota where id = current_setting('uji.n1')::uuid $$,
  $$ values (current_setting('uji.nomor1'), 'belum_dibayar'::text, true,
             current_setting('uji.hari_ini')::date - 3 + 7, true) $$,
  'belum dibayar; jatuh tempo H+7 dari tanggal terbit (3 hari lalu), tidak bergeser oleh revisi'
);

select results_eq(
  $$ select sisa from public.surat_titip_item
      where id in ('00000000-0000-0000-0000-0000000023a1', '00000000-0000-0000-0000-0000000023b1',
                   '00000000-0000-0000-0000-0000000023c1') order by id $$,
  $$ values (9), (10), (10) $$,
  'stok berkurang sekali saat konfirmasi, mengikuti versi 2; pengantaran 9 Des utuh'
);

select results_eq(
  $$ select jenis::text, versi, pelaku_id::text, via_tautan, coalesce(alasan, '-')
       from public.nota_peristiwa where nota_id = current_setting('uji.n1')::uuid order by id $$,
  $$ values ('terbit'::text, 1, '00000000-0000-0000-0000-000000002311'::text, false, '-'::text),
            ('disanggah'::text, 1, '00000000-0000-0000-0000-000000002312'::text, false, 'Keripik sisa 9, bukan 8.'::text),
            ('direvisi'::text, 2, '00000000-0000-0000-0000-000000002311'::text, false, 'Hitung ulang: keripik sisa 9.'::text),
            ('dikonfirmasi'::text, 2, '00000000-0000-0000-0000-000000002312'::text, false, '-'::text) $$,
  'riwayat lengkap: terbit, disanggah, direvisi, dikonfirmasi beserta pelaku dan alasannya'
);

select is(
  (select jumlah_nota from public.reputasi_ringkas('umkm', array['00000000-0000-0000-0000-000000002311'::uuid])),
  1, 'reputasi: nota memenuhi syarat (dikonfirmasi toko pada versi berlaku, versi dibuat UMKM)'
);

select throws_ok(
  $$ select public.konfirmasi_nota(current_setting('uji.n1')::uuid, 2) $$,
  'P0001', 'Nota ini sudah dikonfirmasi.',
  'konfirmasi dua kali ditolak'
);

select throws_ok(
  $$ select public.sanggah_nota(current_setting('uji.n1')::uuid, 2, 'Terlambat menyanggah.') $$,
  'P0001', 'Nota ini sudah dikonfirmasi.',
  'sanggah setelah dikonfirmasi ditolak'
);

-- ---------------------------------------------------------------------------
-- Setelah konfirmasi: revisi ditolak, hitung sisa berikutnya boleh
-- ---------------------------------------------------------------------------

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002311", "role": "authenticated"}', true);

select throws_ok(
  $$ select public.revisi_hitung_sisa(current_setting('uji.n1')::uuid, 2,
       current_setting('uji.isi_v2')::jsonb, 'Ubah lagi.') $$,
  'P0001', 'Nota yang sudah dikonfirmasi tidak bisa direvisi.',
  'revisi setelah dikonfirmasi ditolak'
);

-- Rak sekarang: Keripik 9 (1 Des) + 10 (9 Des), Rempeyek 10.
select lives_ok(
  $$ select set_config('uji.n2', public.hitung_sisa(current_setting('uji.km1')::uuid,
       jsonb_build_array(
         jsonb_build_object('produk_id', current_setting('uji.keripik'), 'sisa_akhir', 5, 'retur', 0, 'ditarik', 0),
         jsonb_build_object('produk_id', current_setting('uji.rempeyek'), 'sisa_akhir', 4, 'retur', 0, 'ditarik', 0)),
       null, null, null, null, gen_random_uuid())::text, true) $$,
  'setelah nota dikonfirmasi, hitung sisa berikutnya diizinkan lagi'
);

select is(
  public.revisi_hitung_sisa(current_setting('uji.n2')::uuid, 1,
    jsonb_build_array(
      jsonb_build_object('produk_id', current_setting('uji.keripik'), 'sisa_akhir', 6, 'retur', 0, 'ditarik', 0),
      jsonb_build_object('produk_id', current_setting('uji.rempeyek'), 'sisa_akhir', 4, 'retur', 0, 'ditarik', 0)),
    'Keripik sisa 6.'),
  2, 'revisi pertama tanpa sanggah (nota masih menunggu konfirmasi)'
);

select is(
  public.revisi_hitung_sisa(current_setting('uji.n2')::uuid, 2,
    jsonb_build_array(
      jsonb_build_object('produk_id', current_setting('uji.keripik'), 'sisa_akhir', 7, 'retur', 0, 'ditarik', 0),
      jsonb_build_object('produk_id', current_setting('uji.rempeyek'), 'sisa_akhir', 4, 'retur', 0, 'ditarik', 0)),
    'Keripik sisa 7.'),
  3, 'revisi kedua menjadi versi 3'
);

select results_eq(
  $$ select sisa from public.surat_titip_item
      where id in ('00000000-0000-0000-0000-0000000023a1', '00000000-0000-0000-0000-0000000023b1',
                   '00000000-0000-0000-0000-0000000023c1') order by id $$,
  $$ values (9), (10), (10) $$,
  'dua kali revisi tidak mengubah stok'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002312", "role": "authenticated"}', true);
select lives_ok(
  $$ select public.konfirmasi_nota(current_setting('uji.n2')::uuid, 3) $$,
  'toko mengonfirmasi versi 3'
);

select results_eq(
  $$ select sisa from public.surat_titip_item
      where id in ('00000000-0000-0000-0000-0000000023a1', '00000000-0000-0000-0000-0000000023b1',
                   '00000000-0000-0000-0000-0000000023c1') order by id $$,
  $$ values (0), (4), (7) $$,
  'stok mengikuti versi 3 sekali saja: Keripik sisa 7 dari antaran 9 Des, Rempeyek 4'
);

select is(
  (select jatuh_tempo from public.nota where id = current_setting('uji.n2')::uuid),
  current_setting('uji.hari_ini')::date + 7,
  'jatuh tempo H+7: terbit hari ini → hari ini + 7'
);

-- ---------------------------------------------------------------------------
-- Nota Rp0 (Kedai Nol, bayar saat kunjungan), terbit 20 hari lalu
-- ---------------------------------------------------------------------------

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002311", "role": "authenticated"}', true);
select set_config('uji.n3', public.hitung_sisa(current_setting('uji.km2')::uuid,
  jsonb_build_array(jsonb_build_object('produk_id', current_setting('uji.keripik'),
    'sisa_akhir', 10, 'retur', 0, 'ditarik', 0)),
  null, null, null, null, gen_random_uuid())::text, true);

reset role;
update public.nota set dihitung_pada = now() - interval '20 days' where id = current_setting('uji.n3')::uuid;
set local role authenticated;

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002313", "role": "authenticated"}', true);
select lives_ok(
  $$ select public.konfirmasi_nota(current_setting('uji.n3')::uuid, 1) $$,
  'toko mengonfirmasi nota Rp0'
);

select results_eq(
  $$ select total_tagihan::int, status::text, lunas_pada is not null, lunas_pada = dikonfirmasi_pada, jatuh_tempo
       from public.nota where id = current_setting('uji.n3')::uuid $$,
  $$ values (0, 'lunas'::text, true, true, current_setting('uji.hari_ini')::date) $$,
  'nota Rp0 langsung lunas saat dikonfirmasi; terbit 20 hari lalu → jatuh tempo hari konfirmasi'
);

-- ---------------------------------------------------------------------------
-- privat.hitung_jatuh_tempo (sama dengan lib/nota/jatuh-tempo.ts)
-- ---------------------------------------------------------------------------

reset role;

select is(
  privat.hitung_jatuh_tempo(jsonb_populate_record(null::public.kontrak,
    '{"jenis_jatuh_tempo": "h_plus", "jatuh_tempo_hari": 7}'), date '2026-12-10', date '2026-12-11'),
  date '2026-12-17', 'h_plus 7: terbit 10 Des, dikonfirmasi 11 Des → 17 Des'
);

select is(
  privat.hitung_jatuh_tempo(jsonb_populate_record(null::public.kontrak,
    '{"jenis_jatuh_tempo": "h_plus", "jatuh_tempo_hari": 7}'), date '2026-12-10', date '2026-12-20'),
  date '2026-12-20', 'h_plus 7: dikonfirmasi 20 Des → 20 Des'
);

select is(
  privat.hitung_jatuh_tempo(jsonb_populate_record(null::public.kontrak,
    '{"jenis_jatuh_tempo": "tanggal_tetap", "jatuh_tempo_tanggal": 25}'), date '2026-12-10', date '2026-12-10'),
  date '2026-12-25', 'tanggal_tetap 25: terbit 10 Des → 25 Des'
);

select is(
  privat.hitung_jatuh_tempo(jsonb_populate_record(null::public.kontrak,
    '{"jenis_jatuh_tempo": "tanggal_tetap", "jatuh_tempo_tanggal": 25}'), date '2026-12-27', date '2026-12-28'),
  date '2027-01-25', 'tanggal_tetap 25: terbit 27 Des → 25 Jan'
);

select is(
  privat.hitung_jatuh_tempo(jsonb_populate_record(null::public.kontrak,
    '{"jenis_jatuh_tempo": "saat_kunjungan"}'), date '2026-12-10', date '2026-12-10'),
  date '2026-12-10', 'saat_kunjungan: tanggal terbit'
);

-- ---------------------------------------------------------------------------
-- Notifikasi (dibaca sebagai admin)
-- ---------------------------------------------------------------------------

select results_eq(
  $$ select jenis, penerima_id::text, tautan
       from public.notifikasi where tautan like '%' || current_setting('uji.n1') order by id $$,
  $$ values ('nota_terbit'::text, '00000000-0000-0000-0000-000000002312'::text, '/toko/nota/' || current_setting('uji.n1')),
            ('nota_disanggah'::text, '00000000-0000-0000-0000-000000002311'::text, '/umkm/nota/' || current_setting('uji.n1')),
            ('nota_direvisi'::text, '00000000-0000-0000-0000-000000002312'::text, '/toko/nota/' || current_setting('uji.n1')),
            ('nota_dikonfirmasi'::text, '00000000-0000-0000-0000-000000002311'::text, '/umkm/nota/' || current_setting('uji.n1')) $$,
  'notifikasi disanggah dan dikonfirmasi ke UMKM, direvisi ke toko, dengan tautan yang benar'
);

select is(
  (select isi like '%Keripik sisa 9, bukan 8.%' from public.notifikasi
    where jenis = 'nota_disanggah' and tautan = '/umkm/nota/' || current_setting('uji.n1')),
  true, 'notifikasi sanggah memuat alasan toko'
);

-- ---------------------------------------------------------------------------
-- Akun ketiga dan pengunjung tanpa login
-- ---------------------------------------------------------------------------

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002314", "role": "authenticated"}', true);

select throws_ok(
  $$ select public.konfirmasi_nota(current_setting('uji.n2')::uuid, 3) $$,
  '42501', 'Nota tidak ditemukan.', 'akun ketiga tidak bisa mengonfirmasi'
);

select throws_ok(
  $$ select public.sanggah_nota(current_setting('uji.n2')::uuid, 3, 'Bukan urusan saya.') $$,
  '42501', 'Nota tidak ditemukan.', 'akun ketiga tidak bisa menyanggah'
);

select throws_ok(
  $$ select public.revisi_hitung_sisa(current_setting('uji.n2')::uuid, 3, '[]'::jsonb, 'Iseng.') $$,
  '42501', 'Nota tidak ditemukan.', 'akun ketiga tidak bisa merevisi'
);

select throws_ok(
  $$ select privat.konfirmasi_nota_inti(current_setting('uji.n2')::uuid, 3, null, true) $$,
  '42501', null, 'fungsi inti tidak bisa dipanggil pengguna'
);

reset role;
set local role anon;

select throws_ok(
  $$ select public.konfirmasi_nota(gen_random_uuid(), 1) $$,
  '42501', null, 'anon tidak bisa memanggil konfirmasi_nota'
);

select throws_ok(
  $$ select public.sanggah_nota(gen_random_uuid(), 1, 'x') $$,
  '42501', null, 'anon tidak bisa memanggil sanggah_nota'
);

select throws_ok(
  $$ select public.revisi_hitung_sisa(gen_random_uuid(), 1, '[]'::jsonb, 'x') $$,
  '42501', null, 'anon tidak bisa memanggil revisi_hitung_sisa'
);

reset role;

select * from finish();
rollback;
