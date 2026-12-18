-- Tes job harian: pengingat jatuh tempo, nota terlambat, pengingat dan lunas otomatis,
-- serta pengingat masa titip habis (alur v2). Tanggal disimulasikan lewat parameter p_hari_ini.
-- Jalankan: npx supabase test db

begin;

create extension if not exists pgtap with schema extensions;

select plan(27);

-- Job membaca semua nota dan titipan di database, termasuk data lain seperti supabase/seed_ramai.sql.
-- Agar angka yang dikembalikan job hanya berasal dari data uji di bawah, job dijalankan dulu untuk
-- rentang tanggal uji. Data lain lalu tercatat "sudah diproses" dan tidak dihitung lagi. Tanpa data
-- lain, langkah ini tidak berbuat apa-apa. Semuanya dibatalkan oleh rollback di akhir tes.
do $$
begin
  perform privat.job_pengingat_jatuh_tempo(d::date), privat.job_kedaluwarsa(d::date)
     from generate_series(date '2026-12-01', date '2026-12-31', interval '1 day') d;
  perform privat.job_nota_terlambat('2030-01-01');
  perform privat.job_lunas_otomatis('2030-01-01');
end $$;

-- Bu Sri (UMKM) dan Kedai Dimas (toko), kemitraan aktif.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000f1', 'sri7@contoh.test', '{"nama": "Bu Sri", "peran": "umkm"}'),
  ('00000000-0000-0000-0000-0000000000f2', 'dimas7@contoh.test', '{"nama": "Dimas", "peran": "toko"}');

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000f1", "role": "authenticated"}', true);
select public.simpan_profil_umkm('Dapur Bu Sri', '1_2_tahun', '5_25_juta', 'Rungkut', 'Surabaya');
select public.buat_produk('Keripik Tempe', 'camilan', 12000, 9600, 60, 6500);
select public.buat_produk('Kue Lapis', 'kue_basah', 5000, 4000, 2, 2500);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000f2", "role": "authenticated"}', true);
select public.simpan_profil_toko('Kedai Dimas', 'kafe', 'Jl. Gubeng 12', 'Gubeng', 'Surabaya',
  '{camilan}', -7.27, 112.75);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000f1", "role": "authenticated"}', true);
select set_config('uji.kemitraan', public.ajukan_kemitraan(
  '00000000-0000-0000-0000-0000000000f2',
  (select jsonb_agg(jsonb_build_object('produk_id', id, 'harga_jual', harga_jual, 'harga_setor', harga_setor_standar))
     from public.produk where umkm_id = '00000000-0000-0000-0000-0000000000f1'),
  'h_plus', 7, null, null, null, null)::text, true);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000f2", "role": "authenticated"}', true);
select public.setujui_kontrak(
  (select id from public.kontrak where kemitraan_id = current_setting('uji.kemitraan')::uuid and versi = 1));

-- Data nota dan pengantaran ditulis langsung sebagai admin (RPC nota ada di jalur lain).
reset role;
update public.notifikasi set dibaca_pada = now()
 where penerima_id in ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000f2');

create temporary table nota_uji (kode text primary key, id uuid not null default gen_random_uuid());
insert into nota_uji (kode) values ('A'), ('B'), ('C'), ('D'), ('L');

-- A: belum dibayar, jatuh tempo 18 Des. B: belum dibayar, jatuh tempo 16 Des.
-- C dan D: toko menandai bayar 10 Des pukul 10.00 WIB. L: sudah lunas.
insert into public.nota (id, nomor, kemitraan_id, kontrak_id, status, total_tagihan, jatuh_tempo,
                         dikonfirmasi_pada, dibuat_oleh, id_permintaan)
select u.id, 'NT-JOB-' || u.kode, k.id, b.id,
       (case u.kode when 'L' then 'lunas' when 'C' then 'dibayar_menurut_toko'
                    when 'D' then 'dibayar_menurut_toko' else 'belum_dibayar' end)::public.status_nota,
       case u.kode when 'A' then 192000 else 96000 end,
       case u.kode when 'A' then date '2026-12-18' else date '2026-12-16' end,
       timestamptz '2026-12-09 10:00+07', k.umkm_id, gen_random_uuid()
  from nota_uji u
  cross join public.kemitraan k
  cross join lateral public.kontrak_berlaku(k.id) b
 where k.id = current_setting('uji.kemitraan')::uuid;

insert into public.pembayaran (nota_id, metode, jumlah, ditandai_oleh, ditandai_pada)
select id, 'transfer', 96000, '00000000-0000-0000-0000-0000000000f2', timestamptz '2026-12-10 10:00+07'
  from nota_uji where kode in ('C', 'D');

-- Pengantaran: 8 keripik kedaluwarsa 19 Des, kue lapis habis (sisa 0) kedaluwarsa 18 Des.
insert into public.surat_titip (id, kemitraan_id, kontrak_id, dibuat_oleh, id_permintaan)
select '00000000-0000-0000-0000-0000000000f9', k.id, b.id, k.umkm_id, gen_random_uuid()
  from public.kemitraan k cross join lateral public.kontrak_berlaku(k.id) b
 where k.id = current_setting('uji.kemitraan')::uuid;
insert into public.surat_titip_item (surat_titip_id, produk_id, jumlah, sisa, kedaluwarsa, harga_jual, harga_setor)
select '00000000-0000-0000-0000-0000000000f9', p.id, 30,
       case p.nama when 'Keripik Tempe' then 8 else 0 end,
       case p.nama when 'Keripik Tempe' then date '2026-12-19' else date '2026-12-18' end,
       p.harga_jual, p.harga_setor_standar
  from public.produk p where p.umkm_id = '00000000-0000-0000-0000-0000000000f1';

create temporary view notif_uji as
select case n.penerima_id when '00000000-0000-0000-0000-0000000000f1' then 'umkm' else 'toko' end as pihak,
       n.jenis, n.judul, n.isi
  from public.notifikasi n
 where n.penerima_id in ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000f2')
   and n.dibaca_pada is null;

-- ---------------------------------------------------------------------------
-- Jatuh tempo dan terlambat
-- ---------------------------------------------------------------------------

select is(privat.job_pengingat_jatuh_tempo('2026-12-17'), 1, '17 Des: satu nota jatuh tempo besok');
select results_eq(
  $$ select pihak, judul, isi from notif_uji where jenis = 'jatuh_tempo' $$,
  $$ values ('toko', 'Setoran jatuh tempo besok', 'Nota NT-JOB-A: Rp192.000 ke Dapur Bu Sri, paling lambat 18 Des.') $$,
  'pengingat H-1 hanya ke toko, dengan nominal dan tanggal'
);
select is(privat.job_pengingat_jatuh_tempo('2026-12-17'), 0, 'job yang berjalan ulang tidak mengirim pengingat dua kali');

select is(privat.job_nota_terlambat('2026-12-17'), 1, '17 Des: nota B (jatuh tempo 16 Des) terlambat');
select results_eq(
  $$ select pihak, judul from notif_uji where jenis = 'nota_terlambat' order by pihak $$,
  $$ values ('toko', 'Setoran terlambat'), ('umkm', 'Setoran dari Kedai Dimas terlambat') $$,
  'notifikasi terlambat dikirim ke toko dan UMKM'
);
select is(privat.job_nota_terlambat('2026-12-18'), 0, 'nota A belum terlambat pada hari jatuh temponya');
select is(privat.job_nota_terlambat('2026-12-19'), 1, '19 Des: nota A terlambat, nota B tidak dikirim ulang');

-- ---------------------------------------------------------------------------
-- Pengingat dan lunas otomatis (ditandai bayar 10 Des)
-- ---------------------------------------------------------------------------

select is(privat.job_lunas_otomatis('2026-12-12'), 0, 'hari ke-2: belum ada yang lunas');
select is((select count(*)::int from notif_uji where jenis = 'pengingat_lunas'), 0, 'hari ke-2: belum ada pengingat');

-- Nota D sudah ditanggapi UMKM sebelum hari ke-3 (Belum diterima), jadi tidak diproses lagi.
update public.pembayaran set status = 'ditolak', ditanggapi_pada = now()
 where nota_id = (select id from nota_uji where kode = 'D');
update public.nota set status = 'bermasalah' where id = (select id from nota_uji where kode = 'D');

select privat.job_lunas_otomatis('2026-12-13');
select results_eq(
  $$ select pihak, judul, isi from notif_uji where jenis = 'pengingat_lunas' $$,
  $$ values ('umkm', 'Cek pembayaran dari Kedai Dimas',
             'Kedai Dimas menandai sudah bayar Rp96.000 untuk nota NT-JOB-C. Nota lunas otomatis dalam 4 hari bila tidak ditanggapi.') $$,
  'hari ke-3: satu pengingat ke UMKM, nota bermasalah tidak diingatkan'
);
select privat.job_lunas_otomatis('2026-12-14');
select is((select count(*)::int from notif_uji where jenis = 'pengingat_lunas'), 1, 'hari ke-4: tidak ada pengingat tambahan');
select privat.job_lunas_otomatis('2026-12-16');
select is((select count(*)::int from notif_uji where jenis = 'pengingat_lunas'), 2, 'hari ke-6: pengingat kedua');

select is(privat.job_lunas_otomatis('2026-12-17'), 1, 'hari ke-7: nota C lunas otomatis');
select results_eq(
  $$ select n.status::text, p.status::text, n.lunas_pada is not null
       from public.nota n join public.pembayaran p on p.nota_id = n.id
      where n.id = (select id from nota_uji where kode = 'C') $$,
  $$ values ('lunas', 'diterima', true) $$,
  'nota lunas dan pembayaran dianggap diterima'
);
select results_eq(
  $$ select jenis::text, pelaku_id from public.nota_peristiwa
      where nota_id = (select id from nota_uji where kode = 'C') $$,
  $$ values ('lunas_otomatis', null::uuid) $$,
  'riwayat nota mencatat lunas otomatis oleh sistem'
);
select results_eq(
  $$ select pihak, judul from notif_uji where jenis = 'lunas_otomatis' order by pihak $$,
  $$ values ('toko', 'Nota NT-JOB-C lunas'), ('umkm', 'Nota NT-JOB-C lunas otomatis') $$,
  'kedua pihak diberi tahu'
);
select is(
  (select status::text from public.nota where id = (select id from nota_uji where kode = 'D')),
  'bermasalah',
  'nota pembayaran bermasalah tidak dilunasi otomatis'
);
select is(privat.job_lunas_otomatis('2026-12-18'), 0, 'nota yang sudah lunas tidak diproses lagi');

-- Job yang terlewat: toko menandai bayar ulang nota D pada 11 Des; job berikutnya baru berjalan
-- 17 Des (hari ke-6 untuk pembayaran baru), jadi pengingat hari ke-3 tidak dikirim terpisah.
update public.nota set status = 'dibayar_menurut_toko' where id = (select id from nota_uji where kode = 'D');
insert into public.pembayaran (nota_id, metode, jumlah, ditandai_oleh, ditandai_pada)
select id, 'tunai', 96000, '00000000-0000-0000-0000-0000000000f2', timestamptz '2026-12-11 09:00+07'
  from nota_uji where kode = 'D';
update public.notifikasi set dibaca_pada = now()
 where penerima_id in ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000f2');
select privat.job_lunas_otomatis('2026-12-17');
select results_eq(
  $$ select isi from notif_uji where jenis = 'pengingat_lunas' $$,
  $$ values ('Kedai Dimas menandai sudah bayar Rp96.000 untuk nota NT-JOB-D. Nota lunas otomatis dalam 1 hari bila tidak ditanggapi.') $$,
  'job yang terlewat hanya mengirim pengingat terbaru, dihitung dari pembayaran ulang'
);

-- ---------------------------------------------------------------------------
-- Kedaluwarsa
-- ---------------------------------------------------------------------------

-- Alur v2: pengingat masa titip habis. UMKM pada H-1 dan hari H, toko pada hari H.
select is(privat.job_kedaluwarsa('2026-12-17'), 0, '17 Des: masa titip keripik (19 Des) belum H-1');
select is(privat.job_kedaluwarsa('2026-12-18'), 1, '18 Des: H-1, pengingat ke UMKM');
select results_eq(
  $$ select pihak, judul, isi from notif_uji where jenis = 'masa_titip_habis' order by pihak $$,
  $$ values ('umkm', 'Besok ambil sisa di Kedai Dimas', 'Masa titip 8 Keripik Tempe habis 19 Des.') $$,
  'H-1 hanya ke UMKM; kue lapis yang sudah habis tidak disebut'
);
select is(privat.job_kedaluwarsa('2026-12-19'), 1, '19 Des: hari H');
select results_eq(
  $$ select pihak, judul from notif_uji where jenis = 'masa_titip_habis' order by pihak, judul $$,
  $$ values ('toko', 'Dapur Bu Sri mengambil sisa hari ini'),
            ('umkm', 'Besok ambil sisa di Kedai Dimas'),
            ('umkm', 'Hari ini ambil sisa di Kedai Dimas') $$,
  'hari H ke UMKM dan toko'
);
select is(privat.job_kedaluwarsa('2026-12-19'), 0, 'pengingat masa titip tidak dikirim ulang');

-- ---------------------------------------------------------------------------
-- Jadwal dan hak akses
-- ---------------------------------------------------------------------------

select is(
  (select schedule from cron.job where jobname = 'titipjual-job-harian'),
  '0 0 * * *',
  'job harian terjadwal pukul 00.00 UTC (07.00 WIB)'
);

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-0000000000f2", "role": "authenticated"}', true);
select throws_ok(
  $$ select privat.job_lunas_otomatis('2030-01-01') $$,
  '42501', null,
  'pengguna biasa tidak bisa menjalankan job lunas otomatis'
);

select * from finish();
rollback;
