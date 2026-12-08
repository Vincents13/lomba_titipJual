-- Profil awal: fungsi penyimpanan untuk alur setelah daftar (pilih peran -> profil -> produk).
-- Fitur: daftar, masuk, dan profil awal sesuai peran (docs/PRD.md, kelompok Publik).
--
-- Semua fungsi di sini SECURITY INVOKER: berjalan sebagai pengguna yang memanggil,
-- sehingga RLS dan hak kolom pada tabel tetap berlaku. Fungsi hanya menyatukan beberapa
-- tulisan menjadi satu transaksi (misalnya umkm + umkm_privat) agar tidak ada data setengah jadi.

-- Mengubah lintang/bujur dari HP menjadi titik geografi. Keduanya kosong berarti tanpa lokasi.
create function privat.titik_dari(p_lat double precision, p_lng double precision)
returns extensions.geography
language plpgsql
immutable
set search_path = ''
as $$
begin
  if p_lat is null and p_lng is null then
    return null;
  end if;
  if p_lat is null or p_lng is null
     or p_lat not between -90 and 90
     or p_lng not between -180 and 180 then
    raise exception 'Koordinat lokasi tidak valid.' using errcode = '22023';
  end if;
  return extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography;
end;
$$;

-- Foto hanya boleh menunjuk ke folder milik pengguna sendiri di Storage ("<id pengguna>/...").
create function privat.cek_jalur_foto(p_jalur text)
returns void
language plpgsql
stable
set search_path = ''
as $$
begin
  if p_jalur is not null and (
       p_jalur not like (select auth.uid())::text || '/%'
       or p_jalur like '%..%'
       or char_length(p_jalur) > 200
     ) then
    raise exception 'Jalur foto tidak valid.' using errcode = '22023';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- UMKM: profil awal (langkah 1/2)
-- ---------------------------------------------------------------------------

create function public.simpan_profil_umkm(
  p_nama_usaha text,
  p_lama_usaha public.lama_usaha,
  p_rentang_omzet public.rentang_omzet,
  p_kelurahan text,
  p_kota text,
  p_lat double precision default null,
  p_lng double precision default null
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_lokasi extensions.geography := privat.titik_dari(p_lat, p_lng);
begin
  if (select privat.peran_saya()) is distinct from 'umkm' then
    raise exception 'Hanya akun UMKM yang dapat mengisi profil UMKM.' using errcode = '42501';
  end if;

  insert into public.umkm (id, nama_usaha, lama_usaha, kelurahan, kota)
  values ((select auth.uid()), trim(p_nama_usaha), p_lama_usaha, trim(p_kelurahan), trim(p_kota))
  on conflict (id) do update
    set nama_usaha = excluded.nama_usaha,
        lama_usaha = excluded.lama_usaha,
        kelurahan = excluded.kelurahan,
        kota = excluded.kota;

  insert into public.umkm_privat as lama (umkm_id, rentang_omzet, lokasi)
  values ((select auth.uid()), p_rentang_omzet, v_lokasi)
  on conflict (umkm_id) do update
    set rentang_omzet = excluded.rentang_omzet,
        lokasi = coalesce(excluded.lokasi, lama.lokasi);
end;
$$;

-- ---------------------------------------------------------------------------
-- UMKM: produk (dipakai langkah 2/2 dan halaman produk)
-- ---------------------------------------------------------------------------

create function public.buat_produk(
  p_nama text,
  p_kategori public.kategori_produk,
  p_harga_jual integer,
  p_harga_setor_standar integer,
  p_masa_simpan_hari integer,
  p_modal integer default null,
  p_no_pirt text default null,
  p_sertifikat_halal text default null,
  p_foto_path text default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  perform privat.cek_jalur_foto(p_foto_path);

  insert into public.produk (
    nama, kategori, harga_jual, harga_setor_standar, masa_simpan_hari,
    no_pirt, sertifikat_halal, foto_path
  )
  values (
    trim(p_nama), p_kategori, p_harga_jual, p_harga_setor_standar, p_masa_simpan_hari,
    nullif(trim(p_no_pirt), ''), nullif(trim(p_sertifikat_halal), ''), p_foto_path
  )
  returning id into v_id;

  if p_modal is not null then
    insert into public.produk_biaya (produk_id, modal) values (v_id, p_modal);
  end if;

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Toko: profil awal (1 langkah)
-- ---------------------------------------------------------------------------

create function public.simpan_profil_toko(
  p_nama text,
  p_jenis public.jenis_toko,
  p_alamat text,
  p_kelurahan text,
  p_kota text,
  p_kategori_diterima public.kategori_produk[],
  p_lat double precision default null,
  p_lng double precision default null,
  p_komisi_persen smallint default null,
  p_jadwal_setor public.jadwal_setor default null,
  p_kapasitas_rak public.kapasitas_rak default null,
  p_foto_depan_path text default null
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_lokasi extensions.geography := privat.titik_dari(p_lat, p_lng);
begin
  if (select privat.peran_saya()) is distinct from 'toko' then
    raise exception 'Hanya akun toko yang dapat mengisi profil toko.' using errcode = '42501';
  end if;
  -- Saat mengubah profil tanpa menandai ulang, pin lama dipakai.
  if v_lokasi is null then
    select t.lokasi into v_lokasi from public.toko t where t.id = (select auth.uid());
  end if;
  if v_lokasi is null then
    raise exception 'Lokasi toko wajib diisi.' using errcode = '22023';
  end if;
  perform privat.cek_jalur_foto(p_foto_depan_path);

  insert into public.toko as lama (
    id, nama, jenis, alamat, kelurahan, kota, lokasi, kategori_diterima,
    komisi_persen, jadwal_setor, kapasitas_rak, foto_depan_path
  )
  values (
    (select auth.uid()), trim(p_nama), p_jenis, trim(p_alamat), nullif(trim(p_kelurahan), ''),
    trim(p_kota), v_lokasi, coalesce(p_kategori_diterima, '{}'),
    p_komisi_persen, p_jadwal_setor, p_kapasitas_rak, p_foto_depan_path
  )
  on conflict (id) do update
    set nama = excluded.nama,
        jenis = excluded.jenis,
        alamat = excluded.alamat,
        kelurahan = excluded.kelurahan,
        kota = excluded.kota,
        lokasi = excluded.lokasi,
        kategori_diterima = excluded.kategori_diterima,
        komisi_persen = excluded.komisi_persen,
        jadwal_setor = excluded.jadwal_setor,
        kapasitas_rak = excluded.kapasitas_rak,
        foto_depan_path = coalesce(excluded.foto_depan_path, lama.foto_depan_path);
end;
$$;

-- ---------------------------------------------------------------------------
-- Hak menjalankan fungsi
-- ---------------------------------------------------------------------------

revoke execute on function
  public.simpan_profil_umkm(text, public.lama_usaha, public.rentang_omzet, text, text,
    double precision, double precision),
  public.buat_produk(text, public.kategori_produk, integer, integer, integer, integer,
    text, text, text),
  public.simpan_profil_toko(text, public.jenis_toko, text, text, text,
    public.kategori_produk[], double precision, double precision, smallint,
    public.jadwal_setor, public.kapasitas_rak, text)
  from public, anon;

grant execute on function
  public.simpan_profil_umkm(text, public.lama_usaha, public.rentang_omzet, text, text,
    double precision, double precision),
  public.buat_produk(text, public.kategori_produk, integer, integer, integer, integer,
    text, text, text),
  public.simpan_profil_toko(text, public.jenis_toko, text, text, text,
    public.kategori_produk[], double precision, double precision, smallint,
    public.jadwal_setor, public.kapasitas_rak, text)
  to authenticated;
