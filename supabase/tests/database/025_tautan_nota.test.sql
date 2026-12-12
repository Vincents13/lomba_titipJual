-- Tes tautan nota WA: buat tautan (hash, cabut lama), lihat tanpa login, aksi tanpa login hanya
-- untuk toko mandiri (konfirmasi, sanggah, tandai bayar), batas 10 percobaan gagal, nota lunas
-- (termasuk lewat job), klaim profil toko mandiri, hak akses, dan reputasi.
-- Jalankan: npx supabase test db
-- Bu Sri mengantar Keripik Tempe (Rp12.000 / setor Rp9.600) ke Kedai Dimas (terdaftar) dan
-- Warung Bu Tini (toko mandiri). Lihat dan aksi tanpa login dipanggil sebagai service_role.

begin;

create extension if not exists pgtap with schema extensions;

select plan(63);

-- Bu Sri (UMKM), Dimas (toko), Rina (toko lain), Tono (UMKM lain).
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000002511', 'sri25@contoh.test', '{"nama": "Bu Sri", "peran": "umkm"}'),
  ('00000000-0000-0000-0000-000000002512', 'dimas25@contoh.test', '{"nama": "Dimas", "peran": "toko"}'),
  ('00000000-0000-0000-0000-000000002513', 'rina25@contoh.test', '{"nama": "Rina", "peran": "toko"}'),
  ('00000000-0000-0000-0000-000000002514', 'tono25@contoh.test', '{"nama": "Tono", "peran": "umkm"}');

select set_config('uji.hari_ini', ((now() at time zone 'Asia/Jakarta')::date)::text, true);
select set_config('uji.tolak', 'Tautan tidak berlaku. Minta tautan baru ke UMKM.', true);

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

-- Bu Sri menghitung sisa Keripik (retur dan ditarik 0). Klaim JWT tetap Bu Sri sesudahnya.
create function pg_temp.terbitkan(p_kemitraan uuid, p_sisa integer)
returns uuid
language plpgsql
as $$
begin
  perform set_config('request.jwt.claims',
    '{"sub": "00000000-0000-0000-0000-000000002511", "role": "authenticated"}', true);
  return public.hitung_sisa(p_kemitraan,
    jsonb_build_array(jsonb_build_object('produk_id', current_setting('uji.keripik'),
      'sisa_akhir', p_sisa, 'retur', 0, 'ditarik', 0)),
    null, null, null, null, gen_random_uuid());
end;
$$;

set local role authenticated;

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002512", "role": "authenticated"}', true);
select public.simpan_profil_toko('Kedai Dimas', 'kafe', 'Jl. Gubeng 12', 'Gubeng', 'Surabaya',
  '{camilan}', -7.27, 112.75);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002513", "role": "authenticated"}', true);
select public.simpan_profil_toko('Kedai Rina', 'warung', 'Jl. Rina 2', 'Gubeng', 'Surabaya',
  '{camilan}', -7.28, 112.76);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002514", "role": "authenticated"}', true);
select public.simpan_profil_umkm('Dapur Tono', '1_2_tahun', '5_25_juta', 'Rungkut', 'Surabaya');

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002511", "role": "authenticated"}', true);
select public.simpan_profil_umkm('Dapur Bu Sri', '1_2_tahun', '5_25_juta', 'Rungkut', 'Surabaya');
select public.buat_produk('Keripik Tempe', 'camilan', 12000, 9600, 60, 6500);
select set_config('uji.keripik', (select id::text from public.produk
  where umkm_id = '00000000-0000-0000-0000-000000002511' and nama = 'Keripik Tempe'), true);
select set_config('uji.harga', jsonb_build_array(
  jsonb_build_object('produk_id', current_setting('uji.keripik'), 'harga_jual', 12000, 'harga_setor', 9600))::text, true);

select set_config('uji.km1', public.ajukan_kemitraan('00000000-0000-0000-0000-000000002512',
  current_setting('uji.harga')::jsonb, 'h_plus', 7, null,
  'Barang rusak atau kedaluwarsa dikembalikan saat kunjungan.', null, null)::text, true);
-- Toko mandiri dengan data pribadi yang tidak boleh muncul di tautan.
select set_config('uji.km2', public.catat_toko_mandiri('Warung Bu Tini',
  current_setting('uji.harga')::jsonb, 'h_plus', 7, null, null, null,
  'Tini Rahayu', '6281234567890', 'Jl. Melati 3')::text, true);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002512", "role": "authenticated"}', true);
select public.setujui_kontrak((select id from public.kontrak
  where kemitraan_id = current_setting('uji.km1')::uuid and versi = 1));

-- Antar 50 Keripik ke masing-masing toko. N1 (Kedai Dimas) dan M1 (Warung Bu Tini) menunggu konfirmasi.
reset role;
select set_config('uji.tm', (select toko_mandiri_id::text from public.kemitraan
  where id = current_setting('uji.km2')::uuid), true);
select pg_temp.antar(current_setting('uji.km1')::uuid, '00000000-0000-0000-0000-0000000025a1',
  current_setting('uji.keripik')::uuid, '2026-12-01 08:00+07', 50, 12000, 9600);
select pg_temp.antar(current_setting('uji.km2')::uuid, '00000000-0000-0000-0000-0000000025b1',
  current_setting('uji.keripik')::uuid, '2026-12-01 08:00+07', 50, 12000, 9600);
select set_config('uji.n1', pg_temp.terbitkan(current_setting('uji.km1')::uuid, 45)::text, true);
select set_config('uji.m1', pg_temp.terbitkan(current_setting('uji.km2')::uuid, 45)::text, true);

-- ---------------------------------------------------------------------------
-- Buat tautan
-- ---------------------------------------------------------------------------

set local role authenticated;

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002512", "role": "authenticated"}', true);
select throws_ok(
  $$ select public.buat_tautan_nota(current_setting('uji.n1')::uuid) $$,
  '42501', 'Hanya UMKM pada nota ini yang dapat membuat tautan nota.',
  'toko tidak bisa membuat tautan nota'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002514", "role": "authenticated"}', true);
select throws_ok(
  $$ select public.buat_tautan_nota(current_setting('uji.m1')::uuid) $$,
  '42501', 'Nota tidak ditemukan.',
  'UMKM lain tidak bisa membuat tautan nota'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002511", "role": "authenticated"}', true);
select matches(
  set_config('uji.t1', public.buat_tautan_nota(current_setting('uji.m1')::uuid), true),
  '^[0-9a-f]{48}$',
  'UMKM pemilik menerima token 24 byte dalam hex'
);
select isnt(
  set_config('uji.t2', public.buat_tautan_nota(current_setting('uji.m1')::uuid), true),
  current_setting('uji.t1'),
  'tautan kedua memakai token baru'
);

-- nota_tautan hanya dapat dibaca admin (berisi token_hash).
reset role;

select results_eq(
  $$ select count(*) filter (where dicabut_pada is null)::int, count(*)::int
       from public.nota_tautan where nota_id = current_setting('uji.m1')::uuid $$,
  $$ values (1, 2) $$,
  'tautan kedua mencabut tautan pertama'
);

select is(
  (select dicabut_pada is null from public.nota_tautan
    where token_hash = extensions.digest(current_setting('uji.t2'), 'sha256')),
  true, 'hash SHA-256 token kedua tersimpan dan aktif'
);

select is(
  (select count(*)::int from public.nota_tautan t
    where position(current_setting('uji.t1') in t::text) > 0
       or position(current_setting('uji.t2') in t::text) > 0),
  0, 'token mentah tidak tersimpan'
);

select is(
  (select kedaluwarsa_pada::date from public.nota_tautan
    where token_hash = extensions.digest(current_setting('uji.t2'), 'sha256')),
  (now() + interval '30 days')::date, 'masa berlaku dari pengaturan tautan_nota_berlaku_hari (30 hari)'
);

-- ---------------------------------------------------------------------------
-- Lihat tanpa login (service_role)
-- ---------------------------------------------------------------------------

set local role service_role;

select is(
  (select array_agg(k order by k collate "C")
     from jsonb_object_keys(public.lihat_tautan_nota(current_setting('uji.t2'))) as k),
  array['baris', 'dihitung_pada', 'jatuh_tempo', 'nama_toko', 'nama_umkm', 'nomor', 'status',
        'sudah_diklaim', 'toko_mandiri_id', 'toko_terdaftar', 'total_tagihan', 'versi_berlaku'],
  'lihat hanya mengembalikan kolom minimum'
);

select results_eq(
  $$ select r->>'nomor' = (select nomor from public.nota where id = current_setting('uji.m1')::uuid),
            r->>'status', (r->>'versi_berlaku')::int, (r->>'total_tagihan')::int,
            r->>'nama_umkm', r->>'nama_toko', (r->>'toko_terdaftar')::boolean,
            r->>'toko_mandiri_id', (r->>'sudah_diklaim')::boolean, r->'jatuh_tempo' = 'null'::jsonb
       from (select public.lihat_tautan_nota(current_setting('uji.t2')) as r) x $$,
  $$ values (true, 'menunggu_konfirmasi'::text, 1, 48000, 'Dapur Bu Sri'::text, 'Warung Bu Tini'::text,
             false, current_setting('uji.tm'), false, true) $$,
  'lihat: nomor, status, versi, total, nama pihak, toko mandiri belum diklaim'
);

select is(
  (select jsonb_array_length(r->'baris') = 1 and (r->'baris'->0) - 'satuan' = jsonb_build_object(
            'nama', 'Keripik Tempe', 'dititip', 50, 'sisa_akhir', 45, 'retur', 0, 'ditarik', 0,
            'laku', 5, 'harga_jual', 12000, 'harga_setor', 9600, 'subtotal', 48000)
     from (select public.lihat_tautan_nota(current_setting('uji.t2')) as r) x),
  true, 'lihat: baris per produk dari versi berlaku'
);

select is(
  (select position('6281234567890' in r::text) = 0 and position('Melati' in r::text) = 0
          and position('Rahayu' in r::text) = 0
     from (select public.lihat_tautan_nota(current_setting('uji.t2')) as r) x),
  true, 'lihat tanpa nomor WA, alamat, atau nama pemilik'
);

select throws_ok(
  $$ select public.lihat_tautan_nota(current_setting('uji.t1')) $$,
  'P0001', current_setting('uji.tolak'), 'tautan yang dicabut ditolak'
);

select throws_ok(
  $$ select public.lihat_tautan_nota('abc') $$,
  'P0001', current_setting('uji.tolak'), 'token berformat salah ditolak dengan pesan yang sama'
);

select throws_ok(
  $$ select public.lihat_tautan_nota(repeat('a', 48)) $$,
  'P0001', current_setting('uji.tolak'), 'token yang tidak ada ditolak dengan pesan yang sama'
);

reset role;
update public.nota_tautan set kedaluwarsa_pada = now() - interval '1 minute'
 where token_hash = extensions.digest(current_setting('uji.t2'), 'sha256');
set local role service_role;

select throws_ok(
  $$ select public.lihat_tautan_nota(current_setting('uji.t2')) $$,
  'P0001', current_setting('uji.tolak'), 'tautan kedaluwarsa ditolak dengan pesan yang sama'
);

reset role;
update public.nota_tautan set kedaluwarsa_pada = now() + interval '30 days'
 where token_hash = extensions.digest(current_setting('uji.t2'), 'sha256');

select results_eq(
  $$ select n.status::text, t.percobaan_gagal,
            (select count(*)::int from public.nota_peristiwa e where e.nota_id = n.id)
       from public.nota n join public.nota_tautan t on t.nota_id = n.id
      where n.id = current_setting('uji.m1')::uuid
        and t.token_hash = extensions.digest(current_setting('uji.t2'), 'sha256') $$,
  $$ values ('menunggu_konfirmasi'::text, 0, 1) $$,
  'lihat dan penolakan tidak mengubah status, percobaan, atau riwayat'
);

-- ---------------------------------------------------------------------------
-- Toko terdaftar: lihat bisa, aksi tanpa login ditolak
-- ---------------------------------------------------------------------------

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002511", "role": "authenticated"}', true);
select set_config('uji.tn', public.buat_tautan_nota(current_setting('uji.n1')::uuid), true);
set local role service_role;

select is(
  (select (r->>'toko_terdaftar')::boolean and r->'toko_mandiri_id' = 'null'::jsonb
     from (select public.lihat_tautan_nota(current_setting('uji.tn')) as r) x),
  true, 'nota toko terdaftar tetap bisa dilihat lewat tautan, tanpa id toko mandiri'
);

select throws_ok(
  $$ select public.konfirmasi_lewat_tautan(current_setting('uji.tn'), 1) $$,
  'P0001', 'Masuk ke akun toko untuk menanggapi nota ini.',
  'konfirmasi lewat tautan untuk toko terdaftar ditolak'
);

select throws_ok(
  $$ select public.sanggah_lewat_tautan(current_setting('uji.tn'), 1, 'Sisa 6.') $$,
  'P0001', 'Masuk ke akun toko untuk menanggapi nota ini.',
  'sanggah lewat tautan untuk toko terdaftar ditolak'
);

select throws_ok(
  $$ select public.tandai_bayar_lewat_tautan(current_setting('uji.tn'), 'tunai') $$,
  'P0001', 'Masuk ke akun toko untuk menanggapi nota ini.',
  'tandai bayar lewat tautan untuk toko terdaftar ditolak'
);

select results_eq(
  $$ select n.status::text, t.percobaan_gagal
       from public.nota n join public.nota_tautan t on t.nota_id = n.id
      where n.id = current_setting('uji.n1')::uuid
        and t.token_hash = extensions.digest(current_setting('uji.tn'), 'sha256') $$,
  $$ values ('menunggu_konfirmasi'::text, 0) $$,
  'nota toko terdaftar tidak berubah; penolakan tidak dihitung sebagai percobaan gagal'
);

-- ---------------------------------------------------------------------------
-- Toko mandiri M1: sanggah → revisi → versi lama ditolak → konfirmasi → tandai bayar → lunas
-- ---------------------------------------------------------------------------

select is(
  public.sanggah_lewat_tautan(current_setting('uji.t2'), 1, 'Sisa di rak 6, bukan 5.'),
  '{"ok": true, "pesan": null}'::jsonb, 'toko mandiri menyanggah lewat tautan'
);

select results_eq(
  $$ select n.status::text, e.pelaku_id is null, e.via_tautan, e.alasan
       from public.nota n join public.nota_peristiwa e on e.nota_id = n.id and e.jenis = 'disanggah'
      where n.id = current_setting('uji.m1')::uuid $$,
  $$ values ('disanggah'::text, true, true, 'Sisa di rak 6, bukan 5.'::text) $$,
  'sanggahan tercatat tanpa pelaku dan via tautan'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002511", "role": "authenticated"}', true);
select is(
  public.revisi_hitung_sisa(current_setting('uji.m1')::uuid, 1,
    jsonb_build_array(jsonb_build_object('produk_id', current_setting('uji.keripik'),
      'sisa_akhir', 44, 'retur', 0, 'ditarik', 0)),
    'Dihitung ulang bersama toko.'),
  2, 'UMKM merevisi menjadi versi 2'
);

reset role;
set local role service_role;

select is(
  public.konfirmasi_lewat_tautan(current_setting('uji.t2'), 1),
  jsonb_build_object('ok', false, 'pesan', 'Nota ini baru saja direvisi. Periksa hitungan terbaru.'),
  'konfirmasi versi lama ditolak dengan pesan dari fungsi inti'
);

select is(
  (select percobaan_gagal from public.nota_tautan
    where token_hash = extensions.digest(current_setting('uji.t2'), 'sha256')),
  1, 'galat fungsi inti menambah percobaan_gagal dan tetap tersimpan'
);

select is(
  public.konfirmasi_lewat_tautan(current_setting('uji.t2'), 2),
  '{"ok": true, "pesan": null}'::jsonb, 'toko mandiri mengonfirmasi versi 2 lewat tautan'
);

select results_eq(
  $$ select n.status::text, n.jatuh_tempo is not null, n.total_tagihan::int, e.pelaku_id is null, e.via_tautan
       from public.nota n join public.nota_peristiwa e on e.nota_id = n.id and e.jenis = 'dikonfirmasi'
      where n.id = current_setting('uji.m1')::uuid $$,
  $$ values ('belum_dibayar'::text, true, 57600, true, true) $$,
  'nota belum dibayar dengan jatuh tempo; konfirmasi tanpa pelaku dan via tautan'
);

select is(
  (select sisa from public.surat_titip_item where id = '00000000-0000-0000-0000-0000000025b1'),
  44, 'stok di rak menjadi sisa akhir versi 2'
);

select is(
  public.sanggah_lewat_tautan(current_setting('uji.t2'), 2, 'Terlambat menyanggah.'),
  jsonb_build_object('ok', false, 'pesan', 'Nota ini sudah dikonfirmasi.'),
  'sanggah setelah konfirmasi ditolak'
);

select is(
  public.tandai_bayar_lewat_tautan(current_setting('uji.t2'), 'tunai', 'Dititipkan ke kurir.'),
  '{"ok": true, "pesan": null}'::jsonb, 'toko mandiri menandai bayar tunai lewat tautan'
);

select results_eq(
  $$ select metode::text, jumlah::int, bukti_path is null, ditandai_oleh is null, via_tautan, catatan, status::text
       from public.pembayaran where nota_id = current_setting('uji.m1')::uuid $$,
  $$ values ('tunai'::text, 57600, true, true, true, 'Dititipkan ke kurir.'::text, 'menunggu'::text) $$,
  'pembayaran penuh tanpa bukti, tanpa pelaku, via tautan'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002511", "role": "authenticated"}', true);
select lives_ok(
  $$ select public.uang_sudah_diterima(current_setting('uji.m1')::uuid) $$,
  'UMKM menyatakan uang sudah diterima'
);

reset role;
set local role service_role;

select throws_ok(
  $$ select public.lihat_tautan_nota(current_setting('uji.t2')) $$,
  'P0001', current_setting('uji.tolak'), 'nota lunas: tautan tidak berlaku'
);

select throws_ok(
  $$ select public.tandai_bayar_lewat_tautan(current_setting('uji.t2'), 'tunai') $$,
  'P0001', current_setting('uji.tolak'), 'nota lunas: aksi lewat tautan ditolak'
);

-- ---------------------------------------------------------------------------
-- M2: lunas lewat job lunas otomatis (job juga mencabut tautan)
-- ---------------------------------------------------------------------------

reset role;
select set_config('uji.m2', pg_temp.terbitkan(current_setting('uji.km2')::uuid, 40)::text, true);
select set_config('uji.t3', public.buat_tautan_nota(current_setting('uji.m2')::uuid), true);
set local role service_role;
select public.konfirmasi_lewat_tautan(current_setting('uji.t3'), 1);
select public.tandai_bayar_lewat_tautan(current_setting('uji.t3'), 'transfer');
reset role;
select privat.job_lunas_otomatis(current_setting('uji.hari_ini')::date + 7);

select results_eq(
  $$ select n.status::text, t.dicabut_pada is not null
       from public.nota n join public.nota_tautan t on t.nota_id = n.id
      where n.id = current_setting('uji.m2')::uuid $$,
  $$ values ('lunas'::text, true) $$,
  'job melunasi nota dan mencabut tautannya'
);

set local role service_role;
select throws_ok(
  $$ select public.lihat_tautan_nota(current_setting('uji.t3')) $$,
  'P0001', current_setting('uji.tolak'), 'nota lunas lewat job: tautan tidak berlaku'
);

-- ---------------------------------------------------------------------------
-- M3: 10 percobaan gagal
-- ---------------------------------------------------------------------------

reset role;
select set_config('uji.m3', pg_temp.terbitkan(current_setting('uji.km2')::uuid, 35)::text, true);
select set_config('uji.t4', public.buat_tautan_nota(current_setting('uji.m3')::uuid), true);
set local role service_role;

select is(
  (select count(*)::int from generate_series(1, 10) g
    where public.konfirmasi_lewat_tautan(current_setting('uji.t4'), 99) ->> 'ok' = 'false'),
  10, 'sepuluh konfirmasi dengan versi salah ditolak'
);

select results_eq(
  $$ select t.percobaan_gagal, n.status::text
       from public.nota_tautan t join public.nota n on n.id = t.nota_id
      where t.token_hash = extensions.digest(current_setting('uji.t4'), 'sha256') $$,
  $$ values (10, 'menunggu_konfirmasi'::text) $$,
  'percobaan_gagal 10, nota tidak berubah'
);

select throws_ok(
  $$ select public.lihat_tautan_nota(current_setting('uji.t4')) $$,
  'P0001', current_setting('uji.tolak'), 'setelah 10 kali gagal tautan tidak bisa dilihat'
);

select throws_ok(
  $$ select public.konfirmasi_lewat_tautan(current_setting('uji.t4'), 1) $$,
  'P0001', current_setting('uji.tolak'), 'setelah 10 kali gagal versi yang benar pun ditolak'
);

-- ---------------------------------------------------------------------------
-- Klaim profil toko mandiri (tautan baru t5 untuk M3)
-- ---------------------------------------------------------------------------

reset role;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002511", "role": "authenticated"}', true);
select set_config('uji.t5', public.buat_tautan_nota(current_setting('uji.m3')::uuid), true);
set local role authenticated;

select throws_ok(
  $$ select public.klaim_toko_mandiri(current_setting('uji.t5')) $$,
  '42501', 'Hanya akun toko yang sudah mengisi profil yang bisa mengklaim toko ini.',
  'UMKM tidak bisa mengklaim toko mandiri'
);

select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002512", "role": "authenticated"}', true);

select throws_ok(
  $$ select public.klaim_toko_mandiri(repeat('0', 48)) $$,
  'P0001', current_setting('uji.tolak'), 'klaim dengan tautan tidak berlaku ditolak'
);

select throws_ok(
  $$ select public.klaim_toko_mandiri(current_setting('uji.tn')) $$,
  'P0001', 'Tautan ini bukan untuk toko mandiri.', 'klaim lewat nota toko terdaftar ditolak'
);

select is(
  public.klaim_toko_mandiri(current_setting('uji.t5'))::text,
  current_setting('uji.tm'), 'toko terdaftar mengklaim profil toko mandiri'
);

select is(
  public.klaim_toko_mandiri(current_setting('uji.t5'))::text,
  current_setting('uji.tm'), 'klaim ulang oleh toko yang sama idempoten'
);

reset role;

select is(
  (select diklaim_toko_id::text from public.toko_mandiri where id = current_setting('uji.tm')::uuid),
  '00000000-0000-0000-0000-000000002512', 'diklaim_toko_id terisi Kedai Dimas'
);

select results_eq(
  $$ select judul, tautan from public.notifikasi
      where penerima_id = '00000000-0000-0000-0000-000000002511' and jenis = 'toko_mandiri_diklaim' $$,
  $$ values ('Warung Bu Tini sekarang punya akun TitipJual'::text,
             '/umkm/toko-mandiri/' || current_setting('uji.km2')) $$,
  'UMKM menerima satu notifikasi klaim (klaim ulang tidak mengirim lagi)'
);

select results_eq(
  $$ select toko_id is null, toko_mandiri_id::text from public.kemitraan
      where id = current_setting('uji.km2')::uuid $$,
  $$ values (true, current_setting('uji.tm')) $$,
  'kemitraan lama tidak dipindah ke toko yang mengklaim'
);

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002513", "role": "authenticated"}', true);
select throws_ok(
  $$ select public.klaim_toko_mandiri(current_setting('uji.t5')) $$,
  'P0001', 'Profil ini sudah diklaim toko lain.', 'toko lain tidak bisa mengklaim profil yang sama'
);

reset role;
set local role service_role;
select is(
  (public.lihat_tautan_nota(current_setting('uji.t5')) ->> 'sudah_diklaim')::boolean,
  true, 'lihat menandai profil sudah diklaim'
);

reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role": "anon"}', true);

select throws_ok(
  $$ select public.klaim_toko_mandiri(current_setting('uji.t5')) $$,
  '42501', null, 'anon tidak bisa memanggil klaim_toko_mandiri'
);

select throws_ok(
  $$ select public.buat_tautan_nota(current_setting('uji.m3')::uuid) $$,
  '42501', null, 'anon tidak bisa memanggil buat_tautan_nota'
);

-- ---------------------------------------------------------------------------
-- Hak akses: lihat dan aksi tanpa login hanya service_role
-- ---------------------------------------------------------------------------

select throws_ok(
  $$ select public.lihat_tautan_nota(current_setting('uji.t5')) $$,
  '42501', null, 'anon tidak bisa memanggil lihat_tautan_nota'
);
select throws_ok(
  $$ select public.konfirmasi_lewat_tautan(current_setting('uji.t5'), 1) $$,
  '42501', null, 'anon tidak bisa memanggil konfirmasi_lewat_tautan'
);
select throws_ok(
  $$ select public.sanggah_lewat_tautan(current_setting('uji.t5'), 1, 'x') $$,
  '42501', null, 'anon tidak bisa memanggil sanggah_lewat_tautan'
);
select throws_ok(
  $$ select public.tandai_bayar_lewat_tautan(current_setting('uji.t5'), 'tunai') $$,
  '42501', null, 'anon tidak bisa memanggil tandai_bayar_lewat_tautan'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub": "00000000-0000-0000-0000-000000002512", "role": "authenticated"}', true);

select throws_ok(
  $$ select public.lihat_tautan_nota(current_setting('uji.t5')) $$,
  '42501', null, 'authenticated tidak bisa memanggil lihat_tautan_nota'
);
select throws_ok(
  $$ select public.konfirmasi_lewat_tautan(current_setting('uji.t5'), 1) $$,
  '42501', null, 'authenticated tidak bisa memanggil konfirmasi_lewat_tautan'
);
select throws_ok(
  $$ select public.sanggah_lewat_tautan(current_setting('uji.t5'), 1, 'x') $$,
  '42501', null, 'authenticated tidak bisa memanggil sanggah_lewat_tautan'
);
select throws_ok(
  $$ select public.tandai_bayar_lewat_tautan(current_setting('uji.t5'), 'tunai') $$,
  '42501', null, 'authenticated tidak bisa memanggil tandai_bayar_lewat_tautan'
);

-- ---------------------------------------------------------------------------
-- Reputasi: Dimas mengonfirmasi N1 lewat akun. M1 dan M2 (lunas lewat tautan) tidak dihitung.
-- ---------------------------------------------------------------------------

select public.konfirmasi_nota(current_setting('uji.n1')::uuid, 1);

select results_eq(
  $$ select jumlah_nota from public.reputasi_ringkas('umkm',
       array['00000000-0000-0000-0000-000000002511'::uuid]) $$,
  $$ values (1) $$,
  'reputasi UMKM hanya menghitung N1; transaksi lewat tautan tidak dihitung'
);

select * from finish();
rollback;
