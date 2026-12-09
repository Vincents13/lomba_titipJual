-- Mode demo ganti peran. Juri masuk dengan akun demo UMKM atau toko, lalu dapat berpindah
-- ke akun pasangannya tanpa keluar-masuk dan tanpa mengetik kata sandi, agar bisa mengikuti
-- transaksi contoh yang sama dari dua sisi. Perpindahan hanya berlaku di antara dua akun
-- yang dipasangkan di sini dan keduanya bertanda is_demo.

create table privat.pasangan_demo (
  umkm_id uuid primary key references public.profiles (id) on delete cascade,
  toko_id uuid not null unique references public.profiles (id) on delete cascade,
  check (umkm_id <> toko_id)
);

alter table privat.pasangan_demo enable row level security;
revoke all on privat.pasangan_demo from public, anon, authenticated;

-- Akun pasangan untuk pengguna demo yang sedang masuk. Kosong untuk akun biasa.
-- Email dikembalikan karena server membutuhkannya untuk membuat sesi akun pasangan.
create function public.akun_pasangan_demo()
returns table (email text, peran public.peran_pengguna, nama text)
language sql
stable
security definer
set search_path = ''
as $$
  select u.email::text, p.peran,
         coalesce(m.nama_usaha, t.nama, p.nama)
    from privat.pasangan_demo d
    join public.profiles saya on saya.id = (select auth.uid()) and saya.is_demo
    join public.profiles p
      on p.id = case when d.umkm_id = saya.id then d.toko_id else d.umkm_id end
     and p.is_demo
    join auth.users u on u.id = p.id
    left join public.umkm m on m.id = p.id
    left join public.toko t on t.id = p.id
   where saya.id in (d.umkm_id, d.toko_id);
$$;

revoke execute on function public.akun_pasangan_demo() from public, anon;
grant execute on function public.akun_pasangan_demo() to authenticated;

-- Akun demo dipakai bersama oleh banyak juri. Email dan kata sandinya tidak boleh diubah
-- (lewat Auth API maupun cara lain), agar satu orang tidak mengunci yang lain. Admin yang
-- memang perlu mengubahnya menjalankan dulu, dalam transaksi yang sama:
--   set local titipjual.ubah_akun_demo = 'on';
create function privat.kunci_akun_demo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(current_setting('titipjual.ubah_akun_demo', true), '') <> 'on'
     and (new.encrypted_password is distinct from old.encrypted_password
          or new.email is distinct from old.email
          or new.phone is distinct from old.phone)
     and exists (select 1 from public.profiles p where p.id = old.id and p.is_demo) then
    raise exception 'Akun demo tidak dapat diubah email atau kata sandinya.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke execute on function privat.kunci_akun_demo() from public, anon, authenticated;

create trigger akun_demo_terkunci
  before update on auth.users
  for each row execute function privat.kunci_akun_demo();
