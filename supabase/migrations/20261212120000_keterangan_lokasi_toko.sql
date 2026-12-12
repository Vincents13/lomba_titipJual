-- Keterangan lokasi toko: petunjuk singkat agar UMKM mudah menemukan toko di lapangan,
-- misalnya "Di dalam kampus ISTTS, sebelah kantin". Opsional, diisi pemilik toko lewat
-- form profil, dan tampil di hasil cari, detail toko, serta profil publik.

alter table public.toko
  add column keterangan_lokasi text check (char_length(keterangan_lokasi) <= 120);

comment on column public.toko.keterangan_lokasi is
  'Petunjuk lokasi dari pemilik toko (opsional, maks. 120 karakter), misalnya "Di dalam kampus ISTTS".';

-- simpan_profil_toko berjalan sebagai pemanggil (security invoker), jadi pemanggil butuh
-- hak kolom ini.
grant insert (keterangan_lokasi), update (keterangan_lokasi) on public.toko to authenticated;

-- Parameter baru ditaruh di akhir dengan nilai bawaan null, sehingga pemanggilan lama tetap
-- berlaku. Form profil selalu mengirim nilainya; isian kosong menghapus keterangan.
drop function public.simpan_profil_toko(text, public.jenis_toko, text, text, text,
  public.kategori_produk[], double precision, double precision, smallint,
  public.jadwal_setor, public.kapasitas_rak, text);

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
  p_foto_depan_path text default null,
  p_keterangan_lokasi text default null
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
    komisi_persen, jadwal_setor, kapasitas_rak, foto_depan_path, keterangan_lokasi
  )
  values (
    (select auth.uid()), trim(p_nama), p_jenis, trim(p_alamat), nullif(trim(p_kelurahan), ''),
    trim(p_kota), v_lokasi, coalesce(p_kategori_diterima, '{}'),
    p_komisi_persen, p_jadwal_setor, p_kapasitas_rak, p_foto_depan_path,
    nullif(trim(p_keterangan_lokasi), '')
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
        foto_depan_path = coalesce(excluded.foto_depan_path, lama.foto_depan_path),
        keterangan_lokasi = excluded.keterangan_lokasi;
end;
$$;

revoke execute on function public.simpan_profil_toko(text, public.jenis_toko, text, text, text,
  public.kategori_produk[], double precision, double precision, smallint,
  public.jadwal_setor, public.kapasitas_rak, text, text)
  from public, anon;

grant execute on function public.simpan_profil_toko(text, public.jenis_toko, text, text, text,
  public.kategori_produk[], double precision, double precision, smallint,
  public.jadwal_setor, public.kapasitas_rak, text, text)
  to authenticated;
