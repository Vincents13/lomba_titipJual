-- Ubah katalog dan modal secara atomik, tanpa mengubah harga kontrak/pengantaran.
create function public.ubah_produk(
  p_id uuid, p_nama text, p_kategori public.kategori_produk,
  p_harga_jual integer, p_harga_setor_standar integer, p_masa_simpan_hari integer,
  p_modal integer default null, p_no_pirt text default null,
  p_sertifikat_halal text default null, p_foto_path text default null
) returns void language plpgsql security invoker set search_path = '' as $$
begin
  if (select privat.peran_saya()) is distinct from 'umkm' then
    raise exception 'Akses ditolak' using errcode = '42501';
  end if;
  perform privat.cek_jalur_foto(p_foto_path);
  update public.produk set nama = trim(p_nama), kategori = p_kategori,
    harga_jual = p_harga_jual, harga_setor_standar = p_harga_setor_standar,
    masa_simpan_hari = p_masa_simpan_hari, no_pirt = nullif(trim(p_no_pirt), ''),
    sertifikat_halal = nullif(trim(p_sertifikat_halal), ''),
    foto_path = coalesce(p_foto_path, foto_path)
  where id = p_id and umkm_id = (select auth.uid());
  if not found then raise exception 'Produk tidak ditemukan' using errcode = '42501'; end if;
  if p_modal is null then
    delete from public.produk_biaya where produk_id = p_id;
  else
    insert into public.produk_biaya (produk_id, modal) values (p_id, p_modal)
    on conflict (produk_id) do update set modal = excluded.modal;
  end if;
end;
$$;
revoke all on function public.ubah_produk(uuid,text,public.kategori_produk,integer,integer,integer,integer,text,text,text) from public, anon;
grant execute on function public.ubah_produk(uuid,text,public.kategori_produk,integer,integer,integer,integer,text,text,text) to authenticated;
