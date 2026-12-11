-- Tes pembayaran nota: toko menandai sudah bayar, UMKM Uang sudah diterima / Belum diterima,
-- UMKM menerima langsung, bukti bayar, status tidak sah, hak akses, kecocokan dengan job lunas
-- otomatis (Vincent) dan reputasi setor tepat waktu (Gilbert), serta notifikasi.
-- Jalankan: npx supabase test db
-- Setiap nota bernilai Rp48.000 (5 Keripik laku × Rp9.600). Nota diterbitkan dan dikonfirmasi
-- lewat pg_temp.terbitkan (sebagai admin dengan klaim JWT pelaku).

begin;

create extension if not exists pgtap with schema extensions;

select plan(56);

-- Bu Sri (UMKM), Dimas (toko, H+7), Pak Nol (toko, bayar saat kunjungan), Rina (akun ketiga).
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000002411', 'sri24@contoh.test', '{"nama": "Bu Sri", "peran": "umkm"}'),
  ('00000000-0000-0000-0000-000000002412', 'dimas24@contoh.test', '{"nama": "Dimas", "peran": "toko"}'),
  ('00000000-0000-0000-0000-000000002413', 'nol24@contoh.test', '{"nama": "Pak Nol", "peran": "toko"}'),
  ('00000000-0000-0000-0000-000000002414', 'rina24@contoh.test', '{"nama": "Rina", "peran": "umkm"}');

select set_config('uji.hari_ini', ((now() at time zone 'Asia/Jakarta')::date)::text, true);

-- Pengantaran satu item (versi kontrak 1 kemitraan itu).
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

-- Bu Sri menghitung sisa Keripik (retur dan ditarik 0), lalu toko mengonfirmasi bila diminta.
create function pg_temp.terbitkan(p_kemitraan uuid, p_toko uuid, p_sisa integer, p_konfirmasi boolean)
returns uuid
language plpgsql
as $$
declare
  v uuid;
begin
  perform set_config('request.jwt.claims',
    '{"sub": "00000000-0000-0000-0000-000000002411", "role": "authenticated"}', true);
  v := public.hitung_sisa(p_kemitraan,
    jsonb_build_array(jsonb_build_object('produk_id', current_setting('uji.keripik'),
      'sisa_akhir', p_sisa, 'retur', 0, 'ditarik', 0)),
    null, null, null, null, gen_random_uuid());
  if p_konfirmasi then
    perform set_config('request.jwt.claims',
      json_build_object('sub', p_toko, 'role', 'authenticated')::text, true);
    perform public.konfirmasi_nota(v, 1);
  end if;
  return v;
end;
$$;

set local role authenticated;

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002412", "role": "authenticated"}', true);
select public.simpan_profil_toko('Kedai Dimas', 'kafe', 'Jl. Gubeng 12', 'Gubeng', 'Surabaya',
  '{camilan}', -7.27, 112.75);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002413", "role": "authenticated"}', true);
select public.simpan_profil_toko('Kedai Nol', 'warung', 'Jl. Nol 1', 'Gubeng', 'Surabaya',
  '{camilan}', -7.28, 112.76);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002411", "role": "authenticated"}', true);
select public.simpan_profil_umkm('Dapur Bu Sri', '1_2_tahun', '5_25_juta', 'Rungkut', 'Surabaya');
select public.buat_produk('Keripik Tempe', 'camilan', 12000, 9600, 60, 6500);
select set_config('uji.keripik', (select id::text from public.produk
  where umkm_id = '00000000-0000-0000-0000-000000002411' and nama = 'Keripik Tempe'), true);
select set_config('uji.harga', jsonb_build_array(
  jsonb_build_object('produk_id', current_setting('uji.keripik'), 'harga_jual', 12000, 'harga_setor', 9600))::text, true);

-- Parameter: toko, item, jenis jatuh tempo, hari, tanggal, aturan retur, catatan, pesan.
select set_config('uji.km1', public.ajukan_kemitraan('00000000-0000-0000-0000-000000002412',
  current_setting('uji.harga')::jsonb, 'h_plus', 7, null,
  'Barang rusak atau kedaluwarsa dikembalikan saat kunjungan.', null, null)::text, true);
select set_config('uji.km2', public.ajukan_kemitraan('00000000-0000-0000-0000-000000002413',
  current_setting('uji.harga')::jsonb, 'saat_kunjungan', null, null,
  'Barang rusak atau kedaluwarsa dikembalikan saat kunjungan.', null, null)::text, true);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002412", "role": "authenticated"}', true);
select public.setujui_kontrak((select id from public.kontrak
  where kemitraan_id = current_setting('uji.km1')::uuid and versi = 1));
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002413", "role": "authenticated"}', true);
select public.setujui_kontrak((select id from public.kontrak
  where kemitraan_id = current_setting('uji.km2')::uuid and versi = 1));

-- Antar Keripik 50 ke Kedai Dimas dan 10 ke Kedai Nol. Terbitkan N1 (Dimas) dan N9 (Nol).
reset role;
select pg_temp.antar(current_setting('uji.km1')::uuid, '00000000-0000-0000-0000-0000000024a1',
  current_setting('uji.keripik')::uuid, '2026-12-01 08:00+07', 50, 12000, 9600);
select pg_temp.antar(current_setting('uji.km2')::uuid, '00000000-0000-0000-0000-0000000024d1',
  current_setting('uji.keripik')::uuid, '2026-12-01 08:00+07', 10, 12000, 9600);

select set_config('uji.n1', pg_temp.terbitkan(current_setting('uji.km1')::uuid,
  '00000000-0000-0000-0000-000000002412', 45, true)::text, true);
select set_config('uji.n9', pg_temp.terbitkan(current_setting('uji.km2')::uuid,
  '00000000-0000-0000-0000-000000002413', 5, true)::text, true);

-- Tautan WA aktif untuk N1, dan berkas bukti di folder N1 serta N9.
insert into public.nota_tautan (nota_id, token_hash, kedaluwarsa_pada)
values (current_setting('uji.n1')::uuid, '\x2401'::bytea, now() + interval '7 days');
insert into storage.objects (bucket_id, name) values
  ('bukti-bayar', current_setting('uji.n1') || '/transfer.jpg'),
  ('bukti-bayar', current_setting('uji.n9') || '/transfer.jpg');

set local role authenticated;

-- ---------------------------------------------------------------------------
-- Hak dan status sebelum toko menandai bayar
-- ---------------------------------------------------------------------------

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002411", "role": "authenticated"}', true);

select throws_ok(
  $$ select public.tandai_sudah_bayar(current_setting('uji.n1')::uuid, 'tunai') $$,
  '42501', 'Hanya toko pada nota ini yang dapat menandai sudah bayar.',
  'UMKM tidak bisa menandai sudah bayar'
);

select throws_ok(
  $$ select public.belum_diterima(current_setting('uji.n1')::uuid, 'Belum masuk.') $$,
  'P0001', 'Toko belum menandai sudah bayar untuk nota ini.',
  'belum diterima dari belum dibayar ditolak'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002412", "role": "authenticated"}', true);

select throws_ok(
  $$ select public.uang_sudah_diterima(current_setting('uji.n1')::uuid, 'tunai') $$,
  '42501', 'Hanya UMKM pada nota ini yang dapat menyatakan uang sudah diterima.',
  'toko tidak bisa menyatakan uang sudah diterima'
);

select throws_ok(
  $$ select public.belum_diterima(current_setting('uji.n1')::uuid) $$,
  '42501', 'Hanya UMKM pada nota ini yang dapat menyatakan uang belum diterima.',
  'toko tidak bisa menyatakan uang belum diterima'
);

-- ---------------------------------------------------------------------------
-- Alur normal N1: tandai bayar (transfer + bukti) → Uang sudah diterima → lunas
-- ---------------------------------------------------------------------------

select throws_ok(
  $$ select public.tandai_sudah_bayar(current_setting('uji.n1')::uuid, 'transfer',
       current_setting('uji.n9') || '/transfer.jpg') $$,
  '22023', 'Bukti bayar bukan untuk nota ini.',
  'bukti dari folder nota lain ditolak'
);

select throws_ok(
  $$ select public.tandai_sudah_bayar(current_setting('uji.n1')::uuid, 'transfer',
       current_setting('uji.n1') || '/tidak-ada.jpg') $$,
  '22023', 'Bukti bayar tidak ditemukan. Unggah ulang buktinya.',
  'bukti yang tidak ada di storage ditolak'
);

select ok(
  set_config('uji.p1', public.tandai_sudah_bayar(current_setting('uji.n1')::uuid, 'transfer',
    current_setting('uji.n1') || '/transfer.jpg', 'Transfer BCA a.n. Dimas.')::text, true) is not null,
  'toko menandai sudah bayar lewat transfer dengan bukti'
);

select results_eq(
  $$ select id::text, metode::text, jumlah::int, bukti_path, status::text, ditandai_oleh::text,
            via_tautan, catatan
       from public.pembayaran where nota_id = current_setting('uji.n1')::uuid $$,
  $$ values (current_setting('uji.p1'), 'transfer'::text, 48000, current_setting('uji.n1') || '/transfer.jpg',
             'menunggu'::text, '00000000-0000-0000-0000-000000002412'::text, false, 'Transfer BCA a.n. Dimas.'::text) $$,
  'pembayaran penuh (Rp48.000) menunggu tanggapan UMKM'
);

select is(
  (select status::text from public.nota where id = current_setting('uji.n1')::uuid),
  'dibayar_menurut_toko', 'nota menjadi dibayar menurut toko'
);

select throws_ok(
  $$ select public.tandai_sudah_bayar(current_setting('uji.n1')::uuid, 'transfer') $$,
  'P0001', 'Toko sudah menandai bayar. Tunggu tanggapan UMKM.',
  'tandai bayar dua kali ditolak'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002411", "role": "authenticated"}', true);

select lives_ok(
  $$ select public.uang_sudah_diterima(current_setting('uji.n1')::uuid, 'tunai') $$,
  'UMKM menyatakan uang sudah diterima'
);

select results_eq(
  $$ select n.status::text, n.lunas_pada is not null, p.metode::text, p.status::text,
            p.ditanggapi_pada is not null,
            (select count(*)::int from public.pembayaran x where x.nota_id = n.id)
       from public.nota n join public.pembayaran p on p.nota_id = n.id
      where n.id = current_setting('uji.n1')::uuid $$,
  $$ values ('lunas'::text, true, 'transfer'::text, 'diterima'::text, true, 1) $$,
  'nota lunas; pembayaran toko diterima, metode dari toko tetap (p_metode diabaikan)'
);

-- nota_tautan hanya dapat dibaca admin (berisi token_hash).
reset role;
select is(
  (select dicabut_pada is not null from public.nota_tautan where nota_id = current_setting('uji.n1')::uuid),
  true, 'tautan WA nota dicabut saat lunas'
);
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002411", "role": "authenticated"}', true);

select results_eq(
  $$ select jenis::text, pelaku_id::text from public.nota_peristiwa
      where nota_id = current_setting('uji.n1')::uuid order by id $$,
  $$ values ('terbit'::text, '00000000-0000-0000-0000-000000002411'::text),
            ('dikonfirmasi'::text, '00000000-0000-0000-0000-000000002412'::text),
            ('ditandai_bayar'::text, '00000000-0000-0000-0000-000000002412'::text),
            ('uang_diterima'::text, '00000000-0000-0000-0000-000000002411'::text) $$,
  'riwayat: terbit, dikonfirmasi, ditandai bayar (toko), uang diterima (UMKM)'
);

select throws_ok(
  $$ select public.uang_sudah_diterima(current_setting('uji.n1')::uuid, 'tunai') $$,
  'P0001', 'Nota ini sudah lunas.', 'uang diterima pada nota lunas ditolak'
);

select throws_ok(
  $$ select public.belum_diterima(current_setting('uji.n1')::uuid) $$,
  'P0001', 'Nota ini sudah lunas.', 'belum diterima pada nota lunas ditolak'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002412", "role": "authenticated"}', true);

select throws_ok(
  $$ select public.tandai_sudah_bayar(current_setting('uji.n1')::uuid, 'tunai') $$,
  'P0001', 'Nota ini sudah lunas.', 'tandai bayar pada nota lunas ditolak'
);

-- ---------------------------------------------------------------------------
-- N2: Belum diterima (dengan alasan) → bermasalah → tandai lagi → diterima
-- ---------------------------------------------------------------------------

reset role;
select set_config('uji.n2', pg_temp.terbitkan(current_setting('uji.km1')::uuid,
  '00000000-0000-0000-0000-000000002412', 40, true)::text, true);
set local role authenticated;

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002412", "role": "authenticated"}', true);
select set_config('uji.p2a', public.tandai_sudah_bayar(current_setting('uji.n2')::uuid, 'tunai')::text, true);
-- Tanda bayar pertama dibuat kemarin agar urutannya jelas.
reset role;
update public.pembayaran set ditandai_pada = now() - interval '1 day' where id = current_setting('uji.p2a')::uuid;
set local role authenticated;

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002411", "role": "authenticated"}', true);

select lives_ok(
  $$ select public.belum_diterima(current_setting('uji.n2')::uuid, 'Uang belum masuk ke rekening.') $$,
  'UMKM menyatakan belum diterima dengan alasan'
);

select results_eq(
  $$ select n.status::text, p.status::text, p.ditanggapi_pada is not null
       from public.nota n join public.pembayaran p on p.nota_id = n.id
      where n.id = current_setting('uji.n2')::uuid $$,
  $$ values ('bermasalah'::text, 'ditolak'::text, true) $$,
  'nota bermasalah, pembayaran toko ditolak'
);

select is(
  (select alasan from public.nota_peristiwa
    where nota_id = current_setting('uji.n2')::uuid and jenis = 'belum_diterima'),
  'Uang belum masuk ke rekening.', 'alasan belum diterima tercatat di riwayat'
);

select throws_ok(
  $$ select public.belum_diterima(current_setting('uji.n2')::uuid) $$,
  'P0001', 'Toko belum menandai sudah bayar untuk nota ini.',
  'belum diterima dua kali ditolak'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002412", "role": "authenticated"}', true);
select lives_ok(
  $$ select public.tandai_sudah_bayar(current_setting('uji.n2')::uuid, 'transfer') $$,
  'toko menandai bayar lagi dari status bermasalah'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002411", "role": "authenticated"}', true);
select lives_ok(
  $$ select public.uang_sudah_diterima(current_setting('uji.n2')::uuid) $$,
  'UMKM menerima pembayaran kedua (tanpa memilih cara bayar)'
);

select results_eq(
  $$ select p.metode::text, p.status::text, n.status::text
       from public.pembayaran p join public.nota n on n.id = p.nota_id
      where p.nota_id = current_setting('uji.n2')::uuid order by p.ditandai_pada $$,
  $$ values ('tunai'::text, 'ditolak'::text, 'lunas'::text),
            ('transfer'::text, 'diterima'::text, 'lunas'::text) $$,
  'pembayaran pertama tetap ditolak, pembayaran kedua diterima, nota lunas'
);

-- ---------------------------------------------------------------------------
-- UMKM menerima langsung: dari belum dibayar, terlambat, dan bermasalah
-- ---------------------------------------------------------------------------

reset role;
select set_config('uji.n3', pg_temp.terbitkan(current_setting('uji.km1')::uuid,
  '00000000-0000-0000-0000-000000002412', 35, true)::text, true);
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002411", "role": "authenticated"}', true);

select throws_ok(
  $$ select public.uang_sudah_diterima(current_setting('uji.n3')::uuid) $$,
  '22023', 'Pilih cara bayar: tunai atau transfer.',
  'menerima langsung tanpa cara bayar ditolak'
);

select lives_ok(
  $$ select public.uang_sudah_diterima(current_setting('uji.n3')::uuid, 'tunai') $$,
  'UMKM menerima tunai langsung dari belum dibayar'
);

select results_eq(
  $$ select p.metode::text, p.jumlah::int, p.status::text, p.ditandai_oleh::text,
            p.ditandai_pada = p.ditanggapi_pada, n.status::text
       from public.pembayaran p join public.nota n on n.id = p.nota_id
      where p.nota_id = current_setting('uji.n3')::uuid $$,
  $$ values ('tunai'::text, 48000, 'diterima'::text, '00000000-0000-0000-0000-000000002411'::text,
             true, 'lunas'::text) $$,
  'pembayaran penuh dicatat UMKM, tanggal bayar = saat UMKM menandai'
);

reset role;
select set_config('uji.n4', pg_temp.terbitkan(current_setting('uji.km1')::uuid,
  '00000000-0000-0000-0000-000000002412', 30, true)::text, true);
update public.nota set jatuh_tempo = current_setting('uji.hari_ini')::date - 3
 where id = current_setting('uji.n4')::uuid;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002411", "role": "authenticated"}', true);

select lives_ok(
  $$ select public.uang_sudah_diterima(current_setting('uji.n4')::uuid, 'transfer') $$,
  'UMKM menerima langsung dari nota yang lewat jatuh tempo'
);

select is(
  (select status::text from public.nota where id = current_setting('uji.n4')::uuid),
  'lunas', 'nota terlambat menjadi lunas'
);

reset role;
select set_config('uji.n5', pg_temp.terbitkan(current_setting('uji.km1')::uuid,
  '00000000-0000-0000-0000-000000002412', 25, true)::text, true);
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002412", "role": "authenticated"}', true);
select set_config('uji.p5a', public.tandai_sudah_bayar(current_setting('uji.n5')::uuid, 'transfer')::text, true);
reset role;
update public.pembayaran set ditandai_pada = now() - interval '1 day' where id = current_setting('uji.p5a')::uuid;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002411", "role": "authenticated"}', true);

select lives_ok(
  $$ select public.belum_diterima(current_setting('uji.n5')::uuid, '   ') $$,
  'belum diterima tanpa alasan diperbolehkan'
);

select results_eq(
  $$ select n.status::text, e.alasan is null
       from public.nota n join public.nota_peristiwa e on e.nota_id = n.id and e.jenis = 'belum_diterima'
      where n.id = current_setting('uji.n5')::uuid $$,
  $$ values ('bermasalah'::text, true) $$,
  'nota bermasalah, alasan kosong'
);

select lives_ok(
  $$ select public.uang_sudah_diterima(current_setting('uji.n5')::uuid, 'tunai') $$,
  'UMKM menerima langsung dari status bermasalah'
);

select results_eq(
  $$ select p.metode::text, p.status::text, p.ditandai_oleh::text
       from public.pembayaran p where p.nota_id = current_setting('uji.n5')::uuid order by p.ditandai_pada $$,
  $$ values ('transfer'::text, 'ditolak'::text, '00000000-0000-0000-0000-000000002412'::text),
            ('tunai'::text, 'diterima'::text, '00000000-0000-0000-0000-000000002411'::text) $$,
  'tanda bayar toko yang ditolak tidak diubah; pembayaran baru dari UMKM diterima'
);

-- ---------------------------------------------------------------------------
-- Cocok dengan job lunas otomatis (Vincent)
-- ---------------------------------------------------------------------------

reset role;
select set_config('uji.n6', pg_temp.terbitkan(current_setting('uji.km1')::uuid,
  '00000000-0000-0000-0000-000000002412', 20, true)::text, true);
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002412", "role": "authenticated"}', true);
select public.tandai_sudah_bayar(current_setting('uji.n6')::uuid, 'tunai');

select privat.job_lunas_otomatis(current_setting('uji.hari_ini')::date + 6);
select is(
  (select status::text from public.nota where id = current_setting('uji.n6')::uuid),
  'dibayar_menurut_toko', 'job hari ke-6 belum melunasi'
);

select privat.job_lunas_otomatis(current_setting('uji.hari_ini')::date + 7);
select results_eq(
  $$ select n.status::text, p.status::text, p.ditandai_oleh::text
       from public.nota n join public.pembayaran p on p.nota_id = n.id
      where n.id = current_setting('uji.n6')::uuid $$,
  $$ values ('lunas'::text, 'diterima'::text, '00000000-0000-0000-0000-000000002412'::text) $$,
  'job hari ke-7 setelah tandai bayar melunasi nota'
);

-- N7: tanda bayar pertama 10 hari lalu ditolak, lalu toko menandai lagi hari ini.
select set_config('uji.n7', pg_temp.terbitkan(current_setting('uji.km1')::uuid,
  '00000000-0000-0000-0000-000000002412', 15, true)::text, true);
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002412", "role": "authenticated"}', true);
select set_config('uji.p7a', public.tandai_sudah_bayar(current_setting('uji.n7')::uuid, 'transfer')::text, true);
update public.pembayaran set ditandai_pada = now() - interval '10 days' where id = current_setting('uji.p7a')::uuid;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002411", "role": "authenticated"}', true);
select public.belum_diterima(current_setting('uji.n7')::uuid, 'Nominal kurang.');
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002412", "role": "authenticated"}', true);
select public.tandai_sudah_bayar(current_setting('uji.n7')::uuid, 'transfer');

select privat.job_lunas_otomatis(current_setting('uji.hari_ini')::date + 6);
select is(
  (select status::text from public.nota where id = current_setting('uji.n7')::uuid),
  'dibayar_menurut_toko', 'hari lunas otomatis dihitung dari tanda bayar baru, bukan yang ditolak'
);

select privat.job_lunas_otomatis(current_setting('uji.hari_ini')::date + 7);
select results_eq(
  $$ select p.status::text, n.status::text
       from public.pembayaran p join public.nota n on n.id = p.nota_id
      where p.nota_id = current_setting('uji.n7')::uuid order by p.ditandai_pada $$,
  $$ values ('ditolak'::text, 'lunas'::text), ('diterima'::text, 'lunas'::text) $$,
  'hari ke-7 dari tanda bayar baru: lunas; tanda bayar lama tetap ditolak'
);

-- ---------------------------------------------------------------------------
-- Cocok dengan reputasi setor tepat waktu (Gilbert)
-- N1–N7 dikonfirmasi Dimas dan lunas. Semua dibayar sebelum jatuh tempo kecuali N4.
-- ---------------------------------------------------------------------------

select results_eq(
  $$ select jumlah_nota, persen from public.reputasi_ringkas('toko',
       array['00000000-0000-0000-0000-000000002412'::uuid]) $$,
  $$ values (7, 86::numeric) $$,
  'reputasi toko: 6 dari 7 nota disetor tepat waktu'
);

-- Pindahkan tanggal tanda bayar N3 ke sehari setelah jatuh tempo; waktu tanggapan tetap.
update public.pembayaran
   set ditandai_pada = ((select jatuh_tempo from public.nota where id = current_setting('uji.n3')::uuid) + 1)::timestamp
                       at time zone 'Asia/Jakarta' + interval '9 hours'
 where nota_id = current_setting('uji.n3')::uuid and status = 'diterima';

select results_eq(
  $$ select jumlah_nota, persen from public.reputasi_ringkas('toko',
       array['00000000-0000-0000-0000-000000002412'::uuid]) $$,
  $$ values (7, 71::numeric) $$,
  'reputasi membaca ditandai_pada pembayaran yang diterima: N3 kini terlambat (5 dari 7)'
);

-- ---------------------------------------------------------------------------
-- Kemitraan berakhir: utang tetap bisa dibayar (N9, Kedai Nol, tunai tanpa bukti)
-- ---------------------------------------------------------------------------

update public.kemitraan set status = 'berakhir' where id = current_setting('uji.km2')::uuid;
set local role authenticated;

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002413", "role": "authenticated"}', true);
select lives_ok(
  $$ select public.tandai_sudah_bayar(current_setting('uji.n9')::uuid, 'tunai') $$,
  'toko menandai bayar tunai tanpa bukti walau kemitraan sudah berakhir'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002411", "role": "authenticated"}', true);
select lives_ok(
  $$ select public.uang_sudah_diterima(current_setting('uji.n9')::uuid) $$,
  'UMKM menerima pembayaran walau kemitraan sudah berakhir'
);

select is(
  (select status::text from public.nota where id = current_setting('uji.n9')::uuid),
  'lunas', 'nota kemitraan yang berakhir lunas'
);

-- ---------------------------------------------------------------------------
-- Nota yang belum dikonfirmasi (N8, menunggu konfirmasi)
-- ---------------------------------------------------------------------------

reset role;
select set_config('uji.n8', pg_temp.terbitkan(current_setting('uji.km1')::uuid,
  '00000000-0000-0000-0000-000000002412', 10, false)::text, true);
set local role authenticated;

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002412", "role": "authenticated"}', true);
select throws_ok(
  $$ select public.tandai_sudah_bayar(current_setting('uji.n8')::uuid, 'tunai') $$,
  'P0001', 'Nota ini belum dikonfirmasi toko.',
  'tandai bayar saat menunggu konfirmasi ditolak'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002411", "role": "authenticated"}', true);
select throws_ok(
  $$ select public.uang_sudah_diterima(current_setting('uji.n8')::uuid, 'tunai') $$,
  'P0001', 'Nota ini belum dikonfirmasi toko.',
  'uang diterima saat menunggu konfirmasi ditolak'
);

-- ---------------------------------------------------------------------------
-- Akun ketiga, fungsi inti, dan pengunjung tanpa login
-- ---------------------------------------------------------------------------

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002414", "role": "authenticated"}', true);

select throws_ok(
  $$ select public.tandai_sudah_bayar(current_setting('uji.n8')::uuid, 'tunai') $$,
  '42501', 'Nota tidak ditemukan.', 'akun ketiga tidak bisa menandai bayar'
);

select throws_ok(
  $$ select public.uang_sudah_diterima(current_setting('uji.n8')::uuid, 'tunai') $$,
  '42501', 'Nota tidak ditemukan.', 'akun ketiga tidak bisa menyatakan uang diterima'
);

select throws_ok(
  $$ select public.belum_diterima(current_setting('uji.n8')::uuid) $$,
  '42501', 'Nota tidak ditemukan.', 'akun ketiga tidak bisa menyatakan belum diterima'
);

select throws_ok(
  $$ select privat.tandai_sudah_bayar_inti(current_setting('uji.n8')::uuid, 'tunai', null, null, null, true) $$,
  '42501', null, 'fungsi inti pembayaran tidak bisa dipanggil pengguna'
);

reset role;
set local role anon;

select throws_ok(
  $$ select public.tandai_sudah_bayar(gen_random_uuid(), 'tunai') $$,
  '42501', null, 'anon tidak bisa memanggil tandai_sudah_bayar'
);

select throws_ok(
  $$ select public.uang_sudah_diterima(gen_random_uuid(), 'tunai') $$,
  '42501', null, 'anon tidak bisa memanggil uang_sudah_diterima'
);

select throws_ok(
  $$ select public.belum_diterima(gen_random_uuid()) $$,
  '42501', null, 'anon tidak bisa memanggil belum_diterima'
);

reset role;

-- ---------------------------------------------------------------------------
-- Notifikasi (dibaca sebagai admin)
-- ---------------------------------------------------------------------------

select results_eq(
  $$ select jenis, penerima_id::text, tautan from public.notifikasi
      where tautan like '%' || current_setting('uji.n2')
        and jenis in ('pembayaran_ditandai', 'pembayaran_belum_diterima', 'nota_lunas')
      order by id $$,
  $$ values ('pembayaran_ditandai'::text, '00000000-0000-0000-0000-000000002411'::text, '/umkm/nota/' || current_setting('uji.n2')),
            ('pembayaran_belum_diterima'::text, '00000000-0000-0000-0000-000000002412'::text, '/toko/nota/' || current_setting('uji.n2')),
            ('pembayaran_ditandai'::text, '00000000-0000-0000-0000-000000002411'::text, '/umkm/nota/' || current_setting('uji.n2')),
            ('nota_lunas'::text, '00000000-0000-0000-0000-000000002412'::text, '/toko/nota/' || current_setting('uji.n2')) $$,
  'notifikasi tandai bayar ke UMKM, belum diterima dan lunas ke toko, dengan tautan yang benar'
);

select is(
  (select isi from public.notifikasi
    where jenis = 'pembayaran_ditandai' and tautan = '/umkm/nota/' || current_setting('uji.n1')),
  'Kedai Dimas menandai sudah bayar Rp48.000 lewat transfer. Periksa uangnya, lalu pilih Uang sudah diterima atau Belum diterima.',
  'isi notifikasi tandai bayar: nama toko, rupiah, cara bayar, dan ajakan memilih'
);

select is(
  (select isi from public.notifikasi
    where jenis = 'pembayaran_belum_diterima' and tautan = '/toko/nota/' || current_setting('uji.n2')),
  'Dapur Bu Sri belum menerima pembayaran Rp48.000. Alasan: Uang belum masuk ke rekening. Bahas lewat chat, lalu tandai bayar lagi bila sudah dibayar.',
  'notifikasi belum diterima memuat alasan dan ajakan chat'
);

select is(
  (select isi from public.notifikasi
    where jenis = 'pembayaran_belum_diterima' and tautan = '/toko/nota/' || current_setting('uji.n5')),
  'Dapur Bu Sri belum menerima pembayaran Rp48.000. Bahas lewat chat, lalu tandai bayar lagi bila sudah dibayar.',
  'notifikasi belum diterima tanpa alasan'
);

select is(
  (select count(*)::int from public.notifikasi
    where tautan like '%' || current_setting('uji.n9') and jenis = 'nota_lunas'
      and penerima_id = '00000000-0000-0000-0000-000000002413'),
  1, 'notifikasi lunas juga ke toko pada kemitraan yang berakhir'
);

select * from finish();
rollback;
