-- Data demo TitipJual: pasangan akun demo Bu Sri (UMKM) dan Kedai Dimas (toko) beserta
-- kemitraan aktif, sesuai cerita di PRD. Semua nama fiktif.
--
-- Dijalankan otomatis oleh `npx supabase db reset` (config.toml [db.seed]). Aman dijalankan
-- ulang: bila akun demo sudah ada, seed dilewati.
-- Kata sandi demo di bawah dibagikan kepada juri lewat berkas pengumpulan, jadi bukan rahasia.
-- Email dan kata sandi akun demo dikunci dari perubahan lewat aplikasi (migrasi mode_demo).
--
-- Pengantaran, nota, dan pembayaran contoh ditambahkan setelah RPC jalur nota tersedia.

do $seed$
declare
  v_sandi constant text := 'Demo-TitipJual-2027';
  v_umkm constant uuid := '7d7d0000-0000-4000-8000-000000000001';
  v_toko constant uuid := '7d7d0000-0000-4000-8000-000000000002';
  v_kemitraan uuid;
  v_kontrak uuid;
begin
  if exists (select 1 from auth.users where id in (v_umkm, v_toko)) then
    raise notice 'Akun demo sudah ada, seed dilewati.';
    return;
  end if;

  -- Akun. Trigger pendaftaran membuat profiles dari raw_user_meta_data.
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new
  ) values
    ('00000000-0000-0000-0000-000000000000', v_umkm, 'authenticated', 'authenticated',
     'demo.umkm@titipjual.test', extensions.crypt(v_sandi, extensions.gen_salt('bf', 10)), now(),
     '{"provider": "email", "providers": ["email"]}',
     '{"nama": "Bu Sri", "peran": "umkm", "no_wa": "6281200000001"}', now(), now(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', v_toko, 'authenticated', 'authenticated',
     'demo.toko@titipjual.test', extensions.crypt(v_sandi, extensions.gen_salt('bf', 10)), now(),
     '{"provider": "email", "providers": ["email"]}',
     '{"nama": "Dimas", "peran": "toko", "no_wa": "6281200000002"}', now(), now(), '', '', '', '');

  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  select u.id::text, u.id,
         jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
         'email', now(), now(), now()
    from auth.users u where u.id in (v_umkm, v_toko);

  update public.profiles set is_demo = true where id in (v_umkm, v_toko);
  insert into privat.pasangan_demo (umkm_id, toko_id) values (v_umkm, v_toko);

  -- Profil UMKM dan produk.
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_umkm, 'role', 'authenticated')::text, true);
  perform public.simpan_profil_umkm('Dapur Bu Sri', '1_2_tahun', '5_25_juta', 'Rungkut Kidul', 'Surabaya',
                                    -7.3290, 112.7700);
  update public.umkm
     set deskripsi = 'Keripik tempe dan rempeyek rumahan, digoreng setiap pagi tanpa pengawet.'
   where id = v_umkm;
  perform public.buat_produk('Keripik Tempe', 'camilan', 12000, 9600, 60, 6500);
  perform public.buat_produk('Rempeyek Kacang', 'camilan', 10000, 8000, 30, 5200);

  -- Profil toko dan aturan menerima titipan.
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_toko, 'role', 'authenticated')::text, true);
  perform public.simpan_profil_toko('Kedai Dimas', 'kafe', 'Jl. Gubeng Kertajaya 12', 'Gubeng', 'Surabaya',
                                    '{camilan,kue_kering,minuman}', -7.2790, 112.7520,
                                    20::smallint, 'mingguan', '30_50');
  update public.toko
     set jam_buka = '08.00–22.00',
         tipe_pengunjung = '{mahasiswa,pekerja_kantor}',
         aturan_retur = 'Barang rusak atau kedaluwarsa dikembalikan ke UMKM saat kunjungan.',
         deskripsi = 'Kafe kecil dekat kampus, ramai mahasiswa sore hingga malam.'
   where id = v_toko;

  -- Bu Sri mengajukan titip, Dimas menyetujui.
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_umkm, 'role', 'authenticated')::text, true);
  v_kemitraan := public.ajukan_kemitraan(
    v_toko,
    (select jsonb_agg(jsonb_build_object('produk_id', id, 'harga_jual', harga_jual,
                                         'harga_setor', harga_setor_standar) order by nama)
       from public.produk where umkm_id = v_umkm),
    'h_plus', 7, null, null, null,
    'Halo Mas Dimas, saya Sri dari Dapur Bu Sri. Saya ingin menitipkan keripik tempe dan rempeyek di kedai.');

  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_toko, 'role', 'authenticated')::text, true);
  select id into v_kontrak from public.kontrak where kemitraan_id = v_kemitraan and versi = 1;
  perform public.setujui_kontrak(v_kontrak);
  insert into public.pesan (kemitraan_id, pengirim_id, isi)
  values (v_kemitraan, v_toko, 'Siap Bu Sri, raknya di dekat kasir ya. Antar Senin pagi bisa?');

  perform set_config('request.jwt.claims', '', true);

  -- Akun demo langsung terverifikasi agar lencana tampil tanpa mengunggah KTP.
  update public.umkm set terverifikasi_pada = now() where id = v_umkm;
  update public.toko set terverifikasi_pada = now() where id = v_toko;

  raise notice 'Akun demo dibuat: demo.umkm@titipjual.test dan demo.toko@titipjual.test.';
end
$seed$;
