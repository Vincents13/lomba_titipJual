-- Toko mandiri dan kesepakatan catatan.
-- Toko mandiri adalah toko langganan tanpa akun yang dicatat sendiri oleh UMKM. Kesepakatannya
-- memakai tabel kemitraan dan kontrak yang sama dengan toko terdaftar, tetapi tidak memerlukan
-- persetujuan toko: kemitraan langsung aktif dan setiap versi langsung berlaku
-- (privat.tulis_versi_kontrak mengisi berlaku_sejak untuk toko mandiri).
-- Perubahan kesepakatan memakai public.usulkan_perubahan_kontrak dan mengakhiri memakai
-- public.akhiri_kemitraan; keduanya sudah menangani toko mandiri.

-- Catat toko mandiri baru beserta kesepakatan versi 1. Mengembalikan id kemitraan.
create function public.catat_toko_mandiri(
  p_nama text,
  p_item jsonb,
  p_jenis_jatuh_tempo public.jenis_jatuh_tempo,
  p_jatuh_tempo_hari integer default null,
  p_jatuh_tempo_tanggal integer default null,
  p_aturan_retur text default null,
  p_catatan text default null,
  p_nama_pemilik text default null,
  p_no_wa text default null,
  p_alamat text default null,
  p_lat double precision default null,
  p_lng double precision default null,
  p_catatan_toko text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
  v_toko_id uuid;
  v_m public.kemitraan;
  v_aturan text := coalesce(
    nullif(trim(p_aturan_retur), ''),
    (select p.nilai #>> '{}' from public.pengaturan p where p.kunci = 'aturan_retur_bawaan')
  );
begin
  if v_saya is null or not exists (select 1 from public.umkm where id = v_saya) then
    raise exception 'Hanya UMKM yang sudah mengisi profil yang bisa mencatat toko mandiri.'
      using errcode = '42501';
  end if;
  if char_length(trim(coalesce(p_nama, ''))) not between 2 and 80 then
    raise exception 'Nama toko 2 sampai 80 huruf.' using errcode = '22023';
  end if;

  insert into public.toko_mandiri (umkm_id, nama, nama_pemilik, no_wa, alamat, lokasi, catatan)
  values (
    v_saya, trim(p_nama), nullif(trim(p_nama_pemilik), ''), nullif(trim(p_no_wa), ''),
    nullif(trim(p_alamat), ''), privat.titik_dari(p_lat, p_lng), nullif(trim(p_catatan_toko), '')
  )
  returning id into v_toko_id;

  insert into public.kemitraan (umkm_id, toko_mandiri_id, status)
  values (v_saya, v_toko_id, 'aktif')
  returning * into v_m;

  perform privat.tulis_versi_kontrak(
    v_m, v_saya, p_item, p_jenis_jatuh_tempo, p_jatuh_tempo_hari,
    p_jatuh_tempo_tanggal, v_aturan, p_catatan
  );

  return v_m.id;
end;
$$;

-- Ubah data toko mandiri. Lokasi lama dipertahankan bila p_lat dan p_lng kosong.
create function public.ubah_toko_mandiri(
  p_toko_mandiri_id uuid,
  p_nama text,
  p_nama_pemilik text default null,
  p_no_wa text default null,
  p_alamat text default null,
  p_lat double precision default null,
  p_lng double precision default null,
  p_catatan_toko text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
begin
  if char_length(trim(coalesce(p_nama, ''))) not between 2 and 80 then
    raise exception 'Nama toko 2 sampai 80 huruf.' using errcode = '22023';
  end if;

  update public.toko_mandiri
     set nama = trim(p_nama),
         nama_pemilik = nullif(trim(p_nama_pemilik), ''),
         no_wa = nullif(trim(p_no_wa), ''),
         alamat = nullif(trim(p_alamat), ''),
         lokasi = coalesce(privat.titik_dari(p_lat, p_lng), lokasi),
         catatan = nullif(trim(p_catatan_toko), '')
   where id = p_toko_mandiri_id and umkm_id = v_saya;
  if not found then
    raise exception 'Toko mandiri tidak ditemukan.' using errcode = '42501';
  end if;
end;
$$;

revoke execute on function
  public.catat_toko_mandiri(text, jsonb, public.jenis_jatuh_tempo, integer, integer, text, text,
    text, text, text, double precision, double precision, text),
  public.ubah_toko_mandiri(uuid, text, text, text, text, double precision, double precision, text)
  from public, anon;
grant execute on function
  public.catat_toko_mandiri(text, jsonb, public.jenis_jatuh_tempo, integer, integer, text, text,
    text, text, text, double precision, double precision, text),
  public.ubah_toko_mandiri(uuid, text, text, text, text, double precision, double precision, text)
  to authenticated;
