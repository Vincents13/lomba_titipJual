-- Skema awal TitipJual, bagian 4: bucket Storage dan kebijakannya.
-- Konvensi path:
--   produk/<umkm_id>/<nama-file>        foto produk (publik)
--   toko/<pemilik_id>/<nama-file>       foto depan toko dan foto UMKM (publik)
--   bukti-bayar/<nota_id>/<nama-file>   bukti transfer (hanya para pihak nota)
-- Unggahan bukti lewat tautan toko mandiri dilakukan server dengan kunci rahasia.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('produk', 'produk', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('toko', 'toko', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('bukti-bayar', 'bukti-bayar', false, 5242880,
    array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

-- Folder pertama harus UUID nota milik para pihak. Nilai bukan UUID ditolak tanpa galat.
create function privat.adalah_pihak_nota_folder(p_folder text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_folder !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then
    return false;
  end if;
  return privat.adalah_pihak_nota(p_folder::uuid);
end;
$$;

-- Foto publik: siapa pun dapat mengunduh lewat URL publik; hanya pemilik folder yang
-- dapat melihat daftar, mengunggah, mengganti, dan menghapus.
create policy "foto publik dikelola pemilik folder: lihat" on storage.objects
  for select to authenticated
  using (
    bucket_id in ('produk', 'toko')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "foto publik dikelola pemilik folder: unggah" on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('produk', 'toko')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "foto publik dikelola pemilik folder: ganti" on storage.objects
  for update to authenticated
  using (
    bucket_id in ('produk', 'toko')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id in ('produk', 'toko')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "foto publik dikelola pemilik folder: hapus" on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('produk', 'toko')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Bukti bayar: dibaca dan diunggah para pihak nota. Tidak dapat diganti atau dihapus.
create policy "bukti bayar dibaca para pihak" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'bukti-bayar'
    and privat.adalah_pihak_nota_folder((storage.foldername(name))[1])
  );

create policy "bukti bayar diunggah para pihak" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'bukti-bayar'
    and privat.adalah_pihak_nota_folder((storage.foldername(name))[1])
  );
