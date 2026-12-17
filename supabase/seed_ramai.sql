-- Data dummy "ramai": 8 UMKM dan 6 toko fiktif di Surabaya beserta riwayat titipan sekitar
-- 7 minggu (antar → hitung sisa → nota → konfirmasi → bayar → lunas), supaya aplikasi terlihat
-- sudah dipakai. Semua nama, nomor WA, dan alamat fiktif.
--
-- Dijalankan setelah seed.sql (akun demo Bu Sri dan Kedai Dimas). Akun demo ikut diberi riwayat:
--   - Bu Sri: 3 toko mitra, nota jatuh tempo hari ini, nota menunggu dicek uangnya, nota menunggu
--     konfirmasi, barang hampir kedaluwarsa, ajakan titip dari toko, dan satu toko mandiri.
--   - Kedai Dimas: 2 mitra, 2 pengajuan titip baru yang menunggu tanggapan (titik merah).
--
-- Semua langkah memakai fungsi aplikasi yang sama dengan pengguna (ajukan_kemitraan,
-- buat_surat_titip, hitung_sisa, konfirmasi_nota, tandai_sudah_bayar, uang_sudah_diterima),
-- jadi aturan dan perhitungan database tetap berlaku. Setelah tiap langkah, waktunya dimundurkan
-- ke tanggal lampau agar riwayat tersebar.
--
-- Kata sandi semua akun dummy sama dengan akun demo (bukan rahasia, lihat seed.sql).
-- Aman dijalankan ulang: bila akun dummy sudah ada, seed dilewati.

-- ---------------------------------------------------------------------------
-- Pembantu sementara (hilang saat koneksi ditutup)
-- ---------------------------------------------------------------------------

create temporary table seed_tanda (notif bigint, peristiwa bigint, pesan bigint);
insert into seed_tanda values (0, 0, 0);

create function pg_temp.sebagai(p_id uuid) returns void language sql as $$
  select set_config('request.jwt.claims',
    case when p_id is null then '' else jsonb_build_object('sub', p_id, 'role', 'authenticated')::text end, true);
$$;

-- Catat id terakhir notifikasi, peristiwa nota, dan pesan.
create function pg_temp.tandai() returns void language sql as $$
  update seed_tanda set
    notif = coalesce((select max(id) from public.notifikasi), 0),
    peristiwa = coalesce((select max(id) from public.nota_peristiwa), 0),
    pesan = coalesce((select max(id) from public.pesan), 0);
$$;

-- Mundurkan waktu baris yang dibuat sejak tandai() terakhir. Notifikasi yang lebih tua dari
-- dua hari dianggap sudah dibaca.
create function pg_temp.geser(p_waktu timestamptz) returns void language sql as $$
  update public.notifikasi
     set dibuat_pada = p_waktu,
         dibaca_pada = case when p_waktu < now() - interval '2 days' then p_waktu + interval '3 hours' end
   where id > (select notif from seed_tanda);
  update public.nota_peristiwa set dibuat_pada = p_waktu where id > (select peristiwa from seed_tanda);
  update public.pesan set dibuat_pada = p_waktu where id > (select pesan from seed_tanda);
  select pg_temp.tandai();
$$;

create function pg_temp.buat_akun(p_id uuid, p_email text, p_nama text, p_peran text, p_wa text, p_sandi text)
returns void language sql as $$
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new
  ) values (
    '00000000-0000-0000-0000-000000000000', p_id, 'authenticated', 'authenticated', p_email,
    extensions.crypt(p_sandi, extensions.gen_salt('bf', 10)), now() - interval '70 days',
    '{"provider": "email", "providers": ["email"]}',
    jsonb_build_object('nama', p_nama, 'peran', p_peran, 'no_wa', p_wa),
    now() - interval '70 days', now(), '', '', '', '');
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (p_id::text, p_id, jsonb_build_object('sub', p_id::text, 'email', p_email, 'email_verified', true),
          'email', now(), now() - interval '70 days', now());
$$;

-- UMKM mengajukan semua produk aktifnya ke toko dengan harga standar, toko menyetujui.
-- Waktunya dimundurkan p_hari hari.
create function pg_temp.bermitra(p_umkm uuid, p_toko uuid, p_hari numeric, p_pesan text, p_balasan text)
returns uuid language plpgsql as $$
declare
  v_km uuid;
  v_kontrak uuid;
  v_t timestamptz := now() - make_interval(secs => p_hari * 86400);
begin
  perform pg_temp.tandai();
  perform pg_temp.sebagai(p_umkm);
  v_km := public.ajukan_kemitraan(
    p_toko,
    (select jsonb_agg(jsonb_build_object('produk_id', id, 'harga_jual', harga_jual,
                                         'harga_setor', harga_setor_standar) order by nama)
       from public.produk where umkm_id = p_umkm and aktif),
    'h_plus', 7, null, null, null, p_pesan);
  perform pg_temp.geser(v_t);

  perform pg_temp.sebagai(p_toko);
  select id into v_kontrak from public.kontrak where kemitraan_id = v_km and versi = 1;
  perform public.setujui_kontrak(v_kontrak);
  if p_balasan is not null then
    insert into public.pesan (kemitraan_id, pengirim_id, isi) values (v_km, p_toko, p_balasan);
  end if;
  perform pg_temp.geser(v_t + interval '5 hours');

  update public.kemitraan set dibuat_pada = v_t where id = v_km;
  update public.kontrak
     set dibuat_pada = v_t,
         disetujui_umkm_pada = v_t,
         disetujui_toko_pada = v_t + interval '5 hours',
         berlaku_sejak = v_t + interval '5 hours'
   where id = v_kontrak;
  perform pg_temp.sebagai(null);
  return v_km;
end;
$$;

-- Titik GPS kunjungan: lokasi toko (atau toko mandiri) digeser acak sekitar 30 m.
create function pg_temp.titik(p_km uuid, out lat double precision, out lng double precision) language sql as $$
  select extensions.st_y(l::extensions.geometry) + (random() - 0.5) * 0.0005,
         extensions.st_x(l::extensions.geometry) + (random() - 0.5) * 0.0005
    from (select coalesce(t.lokasi, m.lokasi) as l
            from public.kemitraan k
            left join public.toko t on t.id = k.toko_id
            left join public.toko_mandiri m on m.id = k.toko_mandiri_id
           where k.id = p_km) x;
$$;

-- Antar barang: semua produk kontrak, jumlah acak sekitar p_jumlah. Waktu dimundurkan ke p_t.
create function pg_temp.antar(p_km uuid, p_jumlah int, p_t timestamptz) returns void language plpgsql as $$
declare
  v_umkm uuid := (select umkm_id from public.kemitraan where id = p_km);
  v_surat uuid;
  v_gps record := pg_temp.titik(p_km);
begin
  perform pg_temp.tandai();
  perform pg_temp.sebagai(v_umkm);
  v_surat := public.buat_surat_titip(
    p_km,
    (select jsonb_agg(jsonb_build_object(
              'produk_id', ki.produk_id,
              'jumlah', greatest(5, p_jumlah + (floor(random() * 11) - 5)::int),
              'kedaluwarsa', (current_date + p.masa_simpan_hari)::text))
       from public.kontrak_item ki
       join public.produk p on p.id = ki.produk_id
      where ki.kontrak_id = (select kb.id from public.kontrak_berlaku(p_km) kb)),
    v_gps.lat, v_gps.lng, 10 + floor(random() * 20)::int, null, gen_random_uuid());
  update public.surat_titip set diantar_pada = p_t, dibuat_pada = p_t where id = v_surat;
  update public.surat_titip_item i
     set kedaluwarsa = (p_t at time zone 'Asia/Jakarta')::date + p.masa_simpan_hari
    from public.produk p
   where p.id = i.produk_id and i.surat_titip_id = v_surat;
  perform pg_temp.geser(p_t);
  perform pg_temp.sebagai(null);
end;
$$;

-- Satu kunjungan: hitung sisa (laku 70–90%), lalu alur nota sampai p_akhir:
-- 'menunggu_konfirmasi' | 'belum_dibayar' | 'dibayar_menurut_toko' | 'lunas'.
create function pg_temp.kunjungan(p_km uuid, p_t timestamptz, p_akhir text) returns uuid language plpgsql as $$
declare
  v_umkm uuid;
  v_toko uuid;
  v_nota uuid;
  v_bayar timestamptz;
  v_gps record := pg_temp.titik(p_km);
begin
  select umkm_id, toko_id into v_umkm, v_toko from public.kemitraan where id = p_km;

  perform pg_temp.tandai();
  perform pg_temp.sebagai(v_umkm);
  v_nota := public.hitung_sisa(
    p_km,
    (select jsonb_agg(jsonb_build_object(
              'produk_id', r.produk_id,
              'sisa_akhir', floor(r.rak * (0.1 + random() * 0.25))::int,
              'retur', floor(r.rak * random() * 0.06)::int,
              'ditarik', 0))
       from (select i.produk_id, sum(i.sisa)::int as rak
               from public.surat_titip_item i
               join public.surat_titip s on s.id = i.surat_titip_id
              where s.kemitraan_id = p_km and i.sisa > 0
              group by i.produk_id) r),
    v_gps.lat, v_gps.lng, 10 + floor(random() * 20)::int, null, gen_random_uuid());
  update public.nota set dihitung_pada = p_t, dibuat_pada = p_t where id = v_nota;
  update public.nota_versi set dibuat_pada = p_t where nota_id = v_nota;
  perform pg_temp.geser(p_t);
  if p_akhir = 'menunggu_konfirmasi' then
    perform pg_temp.sebagai(null);
    return v_nota;
  end if;

  perform pg_temp.sebagai(v_toko);
  perform public.konfirmasi_nota(v_nota, 1);
  update public.nota
     set dikonfirmasi_pada = p_t + interval '2 hours',
         jatuh_tempo = (p_t at time zone 'Asia/Jakarta')::date + 7
   where id = v_nota;
  perform pg_temp.geser(p_t + interval '2 hours');
  if p_akhir = 'belum_dibayar' then
    perform pg_temp.sebagai(null);
    return v_nota;
  end if;

  -- Kebanyakan toko membayar 2–6 hari setelah nota, sebelum jatuh tempo.
  v_bayar := least(p_t + make_interval(days => 2 + floor(random() * 5)::int), now() - interval '1 day');
  perform public.tandai_sudah_bayar(v_nota, case when random() < 0.6 then 'tunai' else 'transfer' end::public.metode_bayar);
  update public.pembayaran set ditandai_pada = v_bayar where nota_id = v_nota;
  perform pg_temp.geser(v_bayar);
  if p_akhir = 'dibayar_menurut_toko' then
    perform pg_temp.sebagai(null);
    return v_nota;
  end if;

  perform pg_temp.sebagai(v_umkm);
  perform public.uang_sudah_diterima(v_nota);
  update public.pembayaran set ditanggapi_pada = v_bayar + interval '4 hours' where nota_id = v_nota;
  update public.nota set lunas_pada = v_bayar + interval '4 hours' where id = v_nota;
  perform pg_temp.geser(v_bayar + interval '4 hours');
  perform pg_temp.sebagai(null);
  return v_nota;
end;
$$;

-- Riwayat satu kemitraan: antar pertama p_hari[1] hari lalu, lalu tiap hari berikutnya di p_hari
-- menjadi kunjungan (hitung sisa + isi ulang rak). Kunjungan terakhir berakhir di p_akhir,
-- yang sebelumnya lunas.
create function pg_temp.riwayat(p_km uuid, p_hari numeric[], p_jumlah int, p_akhir text) returns void
language plpgsql as $$
declare
  i int;
  v_t timestamptz;
begin
  perform pg_temp.antar(p_km, p_jumlah, now() - make_interval(secs => p_hari[1] * 86400));
  for i in 2 .. array_length(p_hari, 1) loop
    v_t := now() - make_interval(secs => p_hari[i] * 86400);
    perform pg_temp.kunjungan(p_km, v_t, case when i = array_length(p_hari, 1) then p_akhir else 'lunas' end);
    perform pg_temp.antar(p_km, p_jumlah, v_t + interval '20 minutes');
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Data
-- ---------------------------------------------------------------------------

do $seed$
declare
  v_sandi constant text := 'pass1234';
  v_sri constant uuid := '7d7d0000-0000-4000-8000-000000000001';
  v_dimas constant uuid := '7d7d0000-0000-4000-8000-000000000002';
  -- UMKM
  v_darmi constant uuid := '7d7d0000-0000-4000-8000-000000000101';
  v_lastri constant uuid := '7d7d0000-0000-4000-8000-000000000102';
  v_aji constant uuid := '7d7d0000-0000-4000-8000-000000000103';
  v_nayla constant uuid := '7d7d0000-0000-4000-8000-000000000104';
  v_harto constant uuid := '7d7d0000-0000-4000-8000-000000000105';
  v_rizky constant uuid := '7d7d0000-0000-4000-8000-000000000106';
  v_citra constant uuid := '7d7d0000-0000-4000-8000-000000000107';
  v_dewi constant uuid := '7d7d0000-0000-4000-8000-000000000108';
  -- Toko
  v_kantin constant uuid := '7d7d0000-0000-4000-8000-000000000201';
  v_pojok constant uuid := '7d7d0000-0000-4000-8000-000000000202';
  v_sarirasa constant uuid := '7d7d0000-0000-4000-8000-000000000203';
  v_berkah constant uuid := '7d7d0000-0000-4000-8000-000000000204';
  v_kopkar constant uuid := '7d7d0000-0000-4000-8000-000000000205';
  v_senja constant uuid := '7d7d0000-0000-4000-8000-000000000206';
  v_km uuid;
  v_km_dimas uuid;
  v_ajakan uuid;
begin
  if not exists (select 1 from public.umkm where id = v_sri) or not exists (select 1 from public.toko where id = v_dimas) then
    raise notice 'Akun demo belum ada. Jalankan seed.sql dulu.';
    return;
  end if;
  if exists (select 1 from auth.users where id = v_darmi) then
    raise notice 'Data dummy ramai sudah ada, seed dilewati.';
    return;
  end if;

  perform setseed(0.2027);

  -- Akun ---------------------------------------------------------------------
  perform pg_temp.buat_akun(v_darmi, 'sambal.darmi@contoh.titipjual.test', 'Bu Darmi', 'umkm', '6281200000101', v_sandi);
  perform pg_temp.buat_akun(v_lastri, 'kue.lastri@contoh.titipjual.test', 'Bu Lastri', 'umkm', '6281200000102', v_sandi);
  perform pg_temp.buat_akun(v_aji, 'kopi.aji@contoh.titipjual.test', 'Mas Aji', 'umkm', '6281200000103', v_sandi);
  perform pg_temp.buat_akun(v_nayla, 'pisang.nayla@contoh.titipjual.test', 'Mbak Nayla', 'umkm', '6281200000104', v_sandi);
  perform pg_temp.buat_akun(v_harto, 'jamu.harto@contoh.titipjual.test', 'Pak Harto', 'umkm', '6281200000105', v_sandi);
  perform pg_temp.buat_akun(v_rizky, 'basreng.rizky@contoh.titipjual.test', 'Mas Rizky', 'umkm', '6281200000106', v_sandi);
  perform pg_temp.buat_akun(v_citra, 'cookies.citra@contoh.titipjual.test', 'Mbak Citra', 'umkm', '6281200000107', v_sandi);
  perform pg_temp.buat_akun(v_dewi, 'rajut.dewi@contoh.titipjual.test', 'Bu Dewi', 'umkm', '6281200000108', v_sandi);
  perform pg_temp.buat_akun(v_kantin, 'kantin.teknik@contoh.titipjual.test', 'Pak Hendra', 'toko', '6281200000201', v_sandi);
  perform pg_temp.buat_akun(v_pojok, 'kopi.pojok@contoh.titipjual.test', 'Mas Bagus', 'toko', '6281200000202', v_sandi);
  perform pg_temp.buat_akun(v_sarirasa, 'sarirasa@contoh.titipjual.test', 'Bu Yuni', 'toko', '6281200000203', v_sandi);
  perform pg_temp.buat_akun(v_berkah, 'berkah.rungkut@contoh.titipjual.test', 'Pak Slamet', 'toko', '6281200000204', v_sandi);
  perform pg_temp.buat_akun(v_kopkar, 'kopkar.sukolilo@contoh.titipjual.test', 'Bu Ratna', 'toko', '6281200000205', v_sandi);
  perform pg_temp.buat_akun(v_senja, 'sinar.senja@contoh.titipjual.test', 'Mbak Laras', 'toko', '6281200000206', v_sandi);

  -- Admin khusus lokal untuk mencoba panel admin dan chat CS (keputusan pemilik 15 Des 2026).
  -- seed_ramai.sql tidak pernah dijalankan di produksi, jadi akun ini tidak ada di server asli.
  perform pg_temp.buat_akun('7d7d0000-0000-4000-8000-0000000009a1', 'admin.lokal@contoh.test', 'Admin Lokal',
                            null, null, v_sandi);
  update public.profiles set is_admin = true where id = '7d7d0000-0000-4000-8000-0000000009a1';

  -- Profil dan produk UMKM ----------------------------------------------------
  perform pg_temp.sebagai(v_darmi);
  perform public.simpan_profil_umkm('Sambal Mbok Darmi', 'lebih_2_tahun', '5_25_juta', 'Wonokromo', 'Surabaya', -7.3005, 112.7370);
  perform public.buat_produk('Sambal Bawang Botol', 'lainnya', 25000, 20000, 90, 13000);
  perform public.buat_produk('Sambal Teri Medan', 'lainnya', 30000, 24000, 60, 16000);

  perform pg_temp.sebagai(v_lastri);
  perform public.simpan_profil_umkm('Kue Kering Bu Lastri', '1_2_tahun', 'kurang_5_juta', 'Tenggilis Mejoyo', 'Surabaya', -7.3200, 112.7520);
  perform public.buat_produk('Nastar Keju', 'kue_kering', 45000, 37000, 60, 26000);
  perform public.buat_produk('Kastengel', 'kue_kering', 48000, 39000, 60, 28000);
  perform public.buat_produk('Putri Salju', 'kue_kering', 40000, 33000, 60, 23000);

  perform pg_temp.sebagai(v_aji);
  perform public.simpan_profil_umkm('Kopi Literan Aji', 'kurang_1_tahun', 'kurang_5_juta', 'Keputih', 'Surabaya', -7.2930, 112.7980);
  perform public.buat_produk('Kopi Susu Gula Aren 250 ml', 'minuman', 18000, 14000, 14, 8000);
  perform public.buat_produk('Cold Brew Hitam 250 ml', 'minuman', 20000, 15500, 21, 9000);

  perform pg_temp.sebagai(v_nayla);
  perform public.simpan_profil_umkm('Keripik Pisang Nayla', 'kurang_1_tahun', 'kurang_5_juta', 'Mulyorejo', 'Surabaya', -7.2660, 112.7810);
  perform public.buat_produk('Keripik Pisang Cokelat', 'camilan', 15000, 12000, 45, 7500);
  perform public.buat_produk('Keripik Pisang Balado', 'camilan', 15000, 12000, 45, 7500);

  perform pg_temp.sebagai(v_harto);
  perform public.simpan_profil_umkm('Jamu Seger Pak Harto', 'lebih_2_tahun', '5_25_juta', 'Sukolilo Baru', 'Surabaya', -7.2560, 112.7900);
  perform public.buat_produk('Jamu Kunyit Asam 250 ml', 'minuman', 10000, 8000, 14, 4500);
  perform public.buat_produk('Jamu Beras Kencur 250 ml', 'minuman', 10000, 8000, 14, 4500);

  perform pg_temp.sebagai(v_rizky);
  perform public.simpan_profil_umkm('Basreng Pedas Rizky', '1_2_tahun', '5_25_juta', 'Pucang Sewu', 'Surabaya', -7.2900, 112.7550);
  perform public.buat_produk('Basreng Pedas Daun Jeruk', 'camilan', 12000, 9500, 60, 6000);
  perform public.buat_produk('Makaroni Pedas', 'camilan', 10000, 8000, 60, 4800);

  perform pg_temp.sebagai(v_citra);
  perform public.simpan_profil_umkm('Cookies Citra', '1_2_tahun', 'kurang_5_juta', 'Rungkut Menanggal', 'Surabaya', -7.3350, 112.7680);
  perform public.buat_produk('Cookies Cokelat Chip', 'kue_kering', 28000, 22500, 45, 14000);
  perform public.buat_produk('Brownies Kering', 'kue_kering', 30000, 24000, 45, 15000);

  perform pg_temp.sebagai(v_dewi);
  perform public.simpan_profil_umkm('Rajut Dewi', 'lebih_2_tahun', 'kurang_5_juta', 'Petemon', 'Surabaya', -7.2600, 112.7200);
  perform public.buat_produk('Gantungan Kunci Rajut', 'lainnya', 15000, 11000, 365, 5000);

  perform pg_temp.sebagai(null);
  update public.umkm u set deskripsi = d.isi
    from (values
      (v_darmi, 'Sambal rumahan resep keluarga sejak 2015. Cabai segar, tanpa pengawet.'),
      (v_lastri, 'Kue kering mentega asli, dipanggang dalam jumlah kecil setiap minggu.'),
      (v_aji, 'Kopi susu dan cold brew botolan dari biji Jawa Timur, disangrai sendiri.'),
      (v_nayla, 'Keripik pisang kepok tipis dengan bumbu cokelat dan balado.'),
      (v_harto, 'Jamu tradisional segar, dibuat pagi hari dari kunyit dan kencur pilihan.'),
      (v_rizky, 'Camilan pedas favorit mahasiswa, level pedas bisa dipesan.'),
      (v_citra, 'Cookies renyah dan brownies kering, cocok untuk teman ngopi.'),
      (v_dewi, 'Kerajinan rajut buatan tangan ibu-ibu PKK Petemon.')
    ) as d(id, isi)
   where u.id = d.id;

  -- Profil toko -------------------------------------------------------------------
  perform pg_temp.sebagai(v_kantin);
  perform public.simpan_profil_toko('Kantin Teknik ISTTS', 'kantin', 'Jl. Ngagel Jaya Tengah 73-77', 'Baratajaya', 'Surabaya',
    '{camilan,kue_kering,minuman}', -7.2913, 112.7582, 15::smallint, 'mingguan', '30_50',
    p_keterangan_lokasi => 'Di dalam kampus ISTTS, gedung E lantai 1 dekat tangga');
  perform pg_temp.sebagai(v_pojok);
  perform public.simpan_profil_toko('Warung Kopi Pojok Gubeng', 'kafe', 'Jl. Gubeng Airlangga IV No. 21', 'Airlangga', 'Surabaya',
    '{camilan,minuman,kue_kering}', -7.2725, 112.7530, 20::smallint, 'mingguan', 'kurang_30',
    p_keterangan_lokasi => 'Pojok gang, sebelah tempat fotokopi');
  perform pg_temp.sebagai(v_sarirasa);
  perform public.simpan_profil_toko('Oleh-oleh Sari Rasa', 'oleh_oleh', 'Jl. Ahmad Yani 211', 'Gayungan', 'Surabaya',
    '{camilan,kue_kering,lainnya}', -7.3330, 112.7290, 25::smallint, 'dua_mingguan', 'lebih_50');
  perform pg_temp.sebagai(v_berkah);
  perform public.simpan_profil_toko('Minimarket Berkah Rungkut', 'minimarket', 'Jl. Rungkut Madya 88', 'Rungkut Kidul', 'Surabaya',
    '{camilan,minuman,lainnya}', -7.3270, 112.7790, 18::smallint, 'mingguan', 'lebih_50');
  perform pg_temp.sebagai(v_kopkar);
  perform public.simpan_profil_toko('Koperasi Karyawan Sukolilo', 'koperasi', 'Jl. Arief Rahman Hakim 100', 'Keputih', 'Surabaya',
    '{camilan,kue_kering,minuman}', -7.2890, 112.7960, 10::smallint, 'dua_mingguan', '30_50',
    p_keterangan_lokasi => 'Lantai dasar gedung rektorat, masuk dari pintu samping');
  perform pg_temp.sebagai(v_senja);
  perform public.simpan_profil_toko('Kafe Sinar Senja', 'kafe', 'Jl. Raya Darmo Permai III No. 9', 'Pradah Kalikendal', 'Surabaya',
    '{camilan,kue_kering,minuman}', -7.2900, 112.6800, 22::smallint, 'mingguan', 'kurang_30');

  perform pg_temp.sebagai(null);
  update public.toko t
     set jam_buka = d.jam, tipe_pengunjung = d.pengunjung, deskripsi = d.isi
    from (values
      (v_kantin, '07.00–17.00', '{mahasiswa,pekerja_kantor}'::text[], 'Kantin mahasiswa teknik, ramai saat jam istirahat siang.'),
      (v_pojok, '10.00–23.00', '{mahasiswa,warga_sekitar}'::text[], 'Warung kopi kecil langganan mahasiswa Unair, buka sampai malam.'),
      (v_sarirasa, '08.00–21.00', '{wisatawan,keluarga}'::text[], 'Pusat oleh-oleh khas Surabaya di jalur bandara.'),
      (v_berkah, '06.00–22.00', '{warga_sekitar,keluarga}'::text[], 'Minimarket lingkungan dengan rak khusus produk UMKM sekitar.'),
      (v_kopkar, '07.30–16.00', '{pekerja_kantor}'::text[], 'Koperasi karyawan, pembeli utama pegawai kampus dan kantor.'),
      (v_senja, '15.00–24.00', '{mahasiswa,pekerja_kantor,keluarga}'::text[], 'Kafe sore dengan rak camilan di dekat kasir.')
    ) as d(id, jam, pengunjung, isi)
   where t.id = d.id;

  -- Lencana terverifikasi untuk sebagian akun
  update public.umkm set terverifikasi_pada = now() - interval '30 days' where id in (v_darmi, v_lastri, v_harto, v_rizky);
  update public.toko set terverifikasi_pada = now() - interval '35 days' where id in (v_kantin, v_sarirasa, v_berkah);

  -- Kemitraan dan riwayat --------------------------------------------------------
  -- Bu Sri (demo) dengan Kedai Dimas: kemitraan dari seed.sql. Nota terakhir jatuh tempo hari ini.
  select id into v_km_dimas from public.kemitraan where umkm_id = v_sri and toko_id = v_dimas and status = 'aktif';
  if v_km_dimas is not null then
    update public.kemitraan set dibuat_pada = now() - interval '52 days' where id = v_km_dimas;
    update public.kontrak
       set dibuat_pada = now() - interval '52 days', disetujui_umkm_pada = now() - interval '52 days',
           disetujui_toko_pada = now() - interval '51 days', berlaku_sejak = now() - interval '51 days'
     where kemitraan_id = v_km_dimas and versi = 1;
    update public.pesan set dibuat_pada = now() - interval '51 days' where kemitraan_id = v_km_dimas;
    update public.notifikasi set dibuat_pada = now() - interval '51 days', dibaca_pada = now() - interval '51 days'
     where penerima_id in (v_sri, v_dimas);
    perform pg_temp.riwayat(v_km_dimas, array[49, 42, 35, 28, 21, 14, 7], 30, 'belum_dibayar');
  end if;

  v_km := pg_temp.bermitra(v_sri, v_kantin, 41,
    'Selamat siang Pak Hendra, saya Sri. Keripik tempe kami cocok untuk camilan mahasiswa.',
    'Boleh Bu, rak camilan dekat kasir masih ada tempat.');
  perform pg_temp.riwayat(v_km, array[40, 33, 26, 19, 12, 4], 25, 'dibayar_menurut_toko');
  -- Satu pengantaran di Kantin Teknik hampir kedaluwarsa, supaya beranda menyarankan kunjungan.
  update public.surat_titip_item i set kedaluwarsa = current_date + 1
    from public.surat_titip s
   where s.id = i.surat_titip_id and s.kemitraan_id = v_km
     and s.diantar_pada = (select min(s2.diantar_pada) from public.surat_titip s2
                             join public.surat_titip_item i2 on i2.surat_titip_id = s2.id
                            where s2.kemitraan_id = v_km and i2.sisa > 0)
     and i.sisa > 0;

  v_km := pg_temp.bermitra(v_sri, v_sarirasa, 31,
    'Bu Yuni, kami ingin menitipkan keripik tempe dan rempeyek untuk rak oleh-oleh.', 'Silakan Bu, antar hari Senin ya.');
  perform pg_temp.riwayat(v_km, array[30, 16, 1], 30, 'menunggu_konfirmasi');

  v_km := pg_temp.bermitra(v_darmi, v_sarirasa, 50, 'Bu Yuni, sambal botol kami awet 3 bulan.', 'Wah cocok untuk oleh-oleh, silakan Bu.');
  perform pg_temp.riwayat(v_km, array[49, 35, 21, 7], 20, 'lunas');
  v_km := pg_temp.bermitra(v_darmi, v_berkah, 38, 'Pak Slamet, saya ingin titip sambal botol.', null);
  perform pg_temp.riwayat(v_km, array[37, 30, 23, 16, 10], 12, 'belum_dibayar');

  v_km := pg_temp.bermitra(v_lastri, v_sarirasa, 45, 'Nastar dan kastengel kami pakai mentega asli.', 'Boleh Bu, kami terima.');
  perform pg_temp.riwayat(v_km, array[44, 30, 16, 2], 15, 'lunas');
  v_km := pg_temp.bermitra(v_lastri, v_senja, 33, 'Mbak Laras, kue kering kami cocok untuk teman kopi.', 'Siap Bu, rak dekat kasir ya.');
  perform pg_temp.riwayat(v_km, array[32, 25, 18, 11, 3], 10, 'belum_dibayar');

  v_km := pg_temp.bermitra(v_aji, v_kantin, 36, 'Pak, kopi susu botolan kami laris di kampus lain.', 'Coba dulu ya Mas, kulkas kami muat.');
  perform pg_temp.riwayat(v_km, array[35, 28, 21, 14, 7], 20, 'lunas');
  v_km := pg_temp.bermitra(v_aji, v_kopkar, 29, 'Bu Ratna, kami ingin titip kopi botolan.', null);
  perform pg_temp.riwayat(v_km, array[28, 14, 3], 15, 'dibayar_menurut_toko');

  v_km := pg_temp.bermitra(v_nayla, v_kantin, 34, 'Pak, keripik pisang kami harga mahasiswa.', 'Boleh Mbak.');
  perform pg_temp.riwayat(v_km, array[33, 26, 19, 12, 5], 20, 'lunas');
  v_km := pg_temp.bermitra(v_nayla, v_pojok, 30, 'Mas Bagus, keripik pisang cocok untuk teman ngopi.', 'Gas, Mbak.');
  perform pg_temp.riwayat(v_km, array[29, 22, 15, 8, 1], 15, 'menunggu_konfirmasi');
  v_km := pg_temp.bermitra(v_nayla, v_dimas, 27, 'Mas Dimas, saya Nayla. Ingin titip keripik pisang.', 'Siap Mbak, raknya sebelah keripik tempe ya.');
  perform pg_temp.riwayat(v_km, array[26, 19, 12, 5], 15, 'lunas');

  v_km := pg_temp.bermitra(v_harto, v_kopkar, 40, 'Bu Ratna, jamu segar kami dikirim tiap pekan.', 'Boleh Pak.');
  perform pg_temp.riwayat(v_km, array[39, 32, 25, 18, 11], 20, 'belum_dibayar');
  v_km := pg_temp.bermitra(v_harto, v_berkah, 24, 'Pak Slamet, jamu kami tanpa pengawet.', null);
  perform pg_temp.riwayat(v_km, array[23, 16, 9, 2], 15, 'lunas');

  v_km := pg_temp.bermitra(v_rizky, v_pojok, 35, 'Mas, basreng pedas kami favorit mahasiswa.', 'Boleh Mas.');
  perform pg_temp.riwayat(v_km, array[34, 27, 20, 13, 6], 25, 'lunas');
  v_km := pg_temp.bermitra(v_rizky, v_kantin, 22, 'Pak Hendra, kami ingin titip basreng dan makaroni pedas.', 'Silakan Mas.');
  perform pg_temp.riwayat(v_km, array[21, 14, 7], 25, 'belum_dibayar');

  v_km := pg_temp.bermitra(v_citra, v_senja, 31, 'Mbak Laras, cookies kami cocok untuk kafe.', 'Boleh Mbak.');
  perform pg_temp.riwayat(v_km, array[30, 23, 16, 9, 2], 12, 'lunas');

  v_km := pg_temp.bermitra(v_dewi, v_sarirasa, 28, 'Bu Yuni, gantungan kunci rajut kami cocok untuk suvenir.', 'Boleh Bu, untuk rak suvenir.');
  perform pg_temp.riwayat(v_km, array[27, 13], 20, 'lunas');

  -- Pengajuan baru ke Kedai Dimas (demo toko) yang menunggu tanggapan: titik merah.
  perform pg_temp.tandai();
  perform pg_temp.sebagai(v_rizky);
  v_km := public.ajukan_kemitraan(
    v_dimas,
    (select jsonb_agg(jsonb_build_object('produk_id', id, 'harga_jual', harga_jual, 'harga_setor', harga_setor_standar))
       from public.produk where umkm_id = v_rizky),
    'h_plus', 7, null, null, null, 'Mas Dimas, basreng pedas kami laris di Warung Kopi Pojok. Boleh titip di kedai?');
  update public.kemitraan set dibuat_pada = now() - interval '20 hours' where id = v_km;
  update public.kontrak set dibuat_pada = now() - interval '20 hours', disetujui_umkm_pada = now() - interval '20 hours' where kemitraan_id = v_km;
  perform pg_temp.geser(now() - interval '20 hours');

  perform pg_temp.sebagai(v_citra);
  v_km := public.ajukan_kemitraan(
    v_dimas,
    (select jsonb_agg(jsonb_build_object('produk_id', id, 'harga_jual', harga_jual, 'harga_setor', harga_setor_standar))
       from public.produk where umkm_id = v_citra),
    'h_plus', 7, null, null, null, 'Halo Mas, cookies kami cocok untuk teman kopi pelanggan kedai.');
  update public.kemitraan set dibuat_pada = now() - interval '3 hours' where id = v_km;
  update public.kontrak set dibuat_pada = now() - interval '3 hours', disetujui_umkm_pada = now() - interval '3 hours' where kemitraan_id = v_km;
  perform pg_temp.geser(now() - interval '3 hours');

  -- Ajakan titip dari Kafe Sinar Senja ke Bu Sri (demo UMKM).
  perform pg_temp.sebagai(v_senja);
  v_ajakan := public.ajak_titip(v_sri, (select id from public.produk where umkm_id = v_sri and nama = 'Keripik Tempe'),
    'Bu Sri, pelanggan sore kami sering cari keripik tempe. Rak camilan kami masih kosong.');
  update public.ajakan_titip set dibuat_pada = now() - interval '6 hours' where id = v_ajakan;
  perform pg_temp.geser(now() - interval '6 hours');

  -- Toko mandiri Bu Sri: warung langganan tanpa aplikasi, ada barang di rak.
  perform pg_temp.sebagai(v_sri);
  v_km := public.catat_toko_mandiri(
    'Warung Mak Yah',
    (select jsonb_agg(jsonb_build_object('produk_id', id, 'harga_jual', harga_jual, 'harga_setor', harga_setor_standar - 400))
       from public.produk where umkm_id = v_sri),
    'saat_kunjungan', null, null, null, null, 'Mak Yah', '6281200000301', 'Gg. Rungkut Lor III No. 5',
    -7.3240, 112.7740, 'Warung kelontong depan musala, buka pagi.');
  perform pg_temp.antar(v_km, 15, now() - interval '5 days');

  -- Hari buka toko dummy (alur v2), bervariasi supaya katalog /jelajah menarik.
  update public.toko set hari_buka = '{1,2,3,4,5}'
   where id = v_kantin;
  update public.toko set hari_buka = '{1,2,3,4,5,6,7}'
   where id = v_pojok;
  update public.toko set hari_buka = '{1,2,3,4,5,6,7}'
   where id = v_sarirasa;
  update public.toko set hari_buka = '{1,2,3,4,5,6,7}'
   where id = v_berkah;
  update public.toko set hari_buka = '{1,2,3,4,5}'
   where id = v_kopkar;
  update public.toko set hari_buka = '{2,3,4,5,6,7}'
   where id = v_senja;

  perform pg_temp.sebagai(null);
  raise notice 'Data dummy ramai dibuat: 8 UMKM, 6 toko, riwayat nota sekitar 7 minggu.';
end
$seed$;
