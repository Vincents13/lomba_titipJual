-- Pencarian memakai lokasi privat pemilik sesi, bukan koordinat UMKM lain.
create function public.lokasi_cari_saya()
returns table(lat double precision, lng double precision)
language sql stable security invoker set search_path = '' as $$
  select extensions.st_y(u.lokasi::extensions.geometry), extensions.st_x(u.lokasi::extensions.geometry)
  from public.umkm_privat u
  where u.umkm_id = (select auth.uid()) and u.lokasi is not null
    and (select privat.peran_saya()) = 'umkm';
$$;
create function public.cari_toko_radius(p_radius_km integer)
returns table(id uuid, jarak_m double precision, lat double precision, lng double precision)
language sql stable security invoker set search_path = '' as $$
  select t.id, extensions.st_distance(u.lokasi, t.lokasi),
    extensions.st_y(t.lokasi::extensions.geometry), extensions.st_x(t.lokasi::extensions.geometry)
  from public.umkm_privat u join public.toko t
    on extensions.st_dwithin(u.lokasi, t.lokasi, case when p_radius_km between 1 and 100 then p_radius_km::double precision * 1000 end)
  where u.umkm_id = (select auth.uid()) and u.lokasi is not null
    and (select privat.peran_saya()) = 'umkm' and t.menerima_titipan
    and p_radius_km between 1 and 100
  order by 2, t.id;
$$;
revoke all on function public.lokasi_cari_saya() from public, anon;
revoke all on function public.cari_toko_radius(integer) from public, anon;
grant execute on function public.lokasi_cari_saya() to authenticated;
grant execute on function public.cari_toko_radius(integer) to authenticated;
