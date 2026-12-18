-- Akun admin untuk juri Techcomfest 2027, dijalankan SEKALI di SQL Editor Supabase produksi
-- (docs/DEPLOY.md langkah 7). Keputusan pemilik 18 Des 2026: kredensialnya ditulis di README
-- bersama akun demo, jadi kata sandinya sama dengan akun demo (lihat seed.sql) dan bukan rahasia.
-- Konsekuensinya, siapa pun yang membaca README bisa membuka panel admin. Hapus atau ganti kata
-- sandi akun ini setelah penjurian selesai.
--
-- Aman dijalankan ulang: bila akun sudah ada, tidak ada yang berubah.

do $admin_juri$
declare
  v_admin constant uuid := '7d7d0000-0000-4000-8000-0000000009a2';
  v_email constant text := 'admin.juri@titipjual.test';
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
    v_email, extensions.crypt('pass1234', extensions.gen_salt('bf', 10)), now(),
    '{"provider": "email", "providers": ["email"]}', '{"nama": "Admin Juri"}', now(), now(), '', '', '', '');
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (v_admin::text, v_admin,
          jsonb_build_object('sub', v_admin::text, 'email', v_email, 'email_verified', true),
          'email', now(), now(), now());
  update public.profiles set is_admin = true where id = v_admin;
end
$admin_juri$;

-- Cek: harus satu baris dengan is_admin = true.
select u.email, p.is_admin
  from auth.users u join public.profiles p on p.id = u.id
 where u.email = 'admin.juri@titipjual.test';
