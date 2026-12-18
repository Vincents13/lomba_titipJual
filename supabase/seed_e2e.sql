-- Pasangan akun khusus tes end-to-end (apps/web/e2e): Dapur Uji (UMKM) dan Kedai Uji (toko),
-- belum bermitra (tes dimulai dari titipan pertama). Produk, harga, dan pin toko sama dengan pasangan demo, jadi
-- angka di tes Playwright sama dengan contoh PRD. Akun demo tidak dipakai tes karena
-- seed_ramai.sql mengisinya dengan riwayat agar terlihat ramai.
--
-- Hanya untuk Supabase lokal (config.toml [db.seed]). Jangan dijalankan di database produksi.
-- Kata sandinya sama dengan akun demo; apps/web/e2e/bantu.ts membacanya dari seed.sql. Bila kata sandi
-- demo diganti, ganti juga v_sandi di bawah.

do $seed$
declare
  v_sandi constant text := 'pass1234';
  v_umkm constant uuid := '7d7d0000-0000-4000-8000-0000000e2e01';
  v_toko constant uuid := '7d7d0000-0000-4000-8000-0000000e2e02';
begin
  if exists (select 1 from auth.users where id in (v_umkm, v_toko)) then
    raise notice 'Akun e2e sudah ada, seed dilewati.';
    return;
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new
  ) values
    ('00000000-0000-0000-0000-000000000000', v_umkm, 'authenticated', 'authenticated',
     'e2e.umkm@contoh.test', extensions.crypt(v_sandi, extensions.gen_salt('bf', 10)), now(),
     '{"provider": "email", "providers": ["email"]}',
     '{"nama": "Uji UMKM", "peran": "umkm", "no_wa": "6281200000901"}', now(), now(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', v_toko, 'authenticated', 'authenticated',
     'e2e.toko@contoh.test', extensions.crypt(v_sandi, extensions.gen_salt('bf', 10)), now(),
     '{"provider": "email", "providers": ["email"]}',
     '{"nama": "Uji Toko", "peran": "toko", "no_wa": "6281200000902"}', now(), now(), '', '', '', '');

  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  select u.id::text, u.id,
         jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
         'email', now(), now(), now()
    from auth.users u where u.id in (v_umkm, v_toko);

  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_umkm, 'role', 'authenticated')::text, true);
  perform public.simpan_profil_umkm('Dapur Uji', '1_2_tahun', '5_25_juta', 'Rungkut Kidul', 'Surabaya',
                                    -7.3290, 112.7700);
  perform public.buat_produk('Keripik Tempe', 'camilan', 12000, 9600, 60, 6500);
  perform public.buat_produk('Rempeyek Kacang', 'camilan', 10000, 8000, 30, 5200);

  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_toko, 'role', 'authenticated')::text, true);
  perform public.simpan_profil_toko('Kedai Uji', 'kafe', 'Jl. Gubeng Kertajaya 12', 'Gubeng', 'Surabaya',
                                    '{camilan,kue_kering,minuman}', -7.2790, 112.7520,
                                    20::smallint, 'mingguan', '30_50');

  -- Kedai Uji menerima titipan dengan komisi 20%. Lama titip dan jadwal bayar dipilih UMKM saat titip.
  update public.toko set menerima_titipan = true where id = v_toko;

  perform set_config('request.jwt.claims', '', true);
  -- Notifikasi awal ditandai dibaca agar layar tes bersih.
  update public.notifikasi set dibaca_pada = now() where penerima_id in (v_umkm, v_toko);

  raise notice 'Akun e2e dibuat: e2e.umkm@contoh.test dan e2e.toko@contoh.test.';
end
$seed$;

-- Admin khusus lokal untuk mencoba panel admin dan chat CS (keputusan pemilik 15 Des 2026).
-- Dipindah dari seed_ramai.sql (18 Des 2026) karena seed_ramai.sql kini juga dijalankan di
-- produksi sebagai data dummy, sedangkan kata sandi ini dibagikan ke juri. Admin produksi dibuat
-- terpisah (lihat docs/DEPLOY.md).
do $admin$
declare
  v_admin constant uuid := '7d7d0000-0000-4000-8000-0000000009a1';
begin
  if exists (select 1 from auth.users where id = v_admin) then
    return;
  end if;
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new
  ) values (
    '00000000-0000-0000-0000-000000000000', v_admin, 'authenticated', 'authenticated',
    'admin.lokal@contoh.test', extensions.crypt('pass1234', extensions.gen_salt('bf', 10)), now(),
    '{"provider": "email", "providers": ["email"]}', '{"nama": "Admin Lokal"}', now(), now(), '', '', '', '');
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (v_admin::text, v_admin,
          jsonb_build_object('sub', v_admin::text, 'email', 'admin.lokal@contoh.test', 'email_verified', true),
          'email', now(), now(), now());
  update public.profiles set is_admin = true where id = v_admin;
end
$admin$;
