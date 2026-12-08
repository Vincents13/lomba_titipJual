-- Skema awal TitipJual, bagian 1: akun dan katalog.
-- Acuan: docs/PRD.md dan docs/ARSITEKTUR.md (Model data yang direncanakan).
--
-- Pola akses yang dipakai di semua migrasi:
-- * Setiap tabel publik memakai RLS. Hak anon/authenticated dicabut lalu diberikan ulang
--   secara eksplisit, termasuk per kolom bila ada kolom yang tidak boleh diubah pengguna.
-- * Fungsi bantu RLS ada di skema `privat`, yang tidak diekspos oleh Data API.
-- * Perubahan stok dan uang (kontrak, surat titip, nota, pembayaran) hanya lewat RPC
--   di migrasi berikutnya, sehingga tabel-tabel itu tidak punya kebijakan tulis.

create extension if not exists postgis with schema extensions;

create schema if not exists privat;
grant usage on schema privat to anon, authenticated, service_role;
-- Peran layanan Auth menjalankan trigger pembuatan profil di auth.users.
grant usage on schema privat to supabase_auth_admin;

-- ---------------------------------------------------------------------------
-- Tipe
-- ---------------------------------------------------------------------------

create type public.peran_pengguna as enum ('umkm', 'toko');

create type public.jenis_toko as enum (
  'kafe', 'kantin', 'koperasi', 'oleh_oleh', 'warung', 'minimarket', 'lainnya'
);

-- Pilihan di profil awal (mengikuti prototipe). Dipakai syarat label Sedang Merintis:
-- usia usaha <= 2 tahun berarti kurang_1_tahun atau 1_2_tahun,
-- omzet <= Rp25 juta berarti kurang_5_juta atau 5_25_juta.
create type public.lama_usaha as enum ('kurang_1_tahun', '1_2_tahun', 'lebih_2_tahun');
create type public.rentang_omzet as enum ('kurang_5_juta', '5_25_juta', 'lebih_25_juta');

-- Satu daftar kategori untuk produk dan kategori yang diterima toko, agar bisa dicocokkan.
create type public.kategori_produk as enum (
  'camilan', 'kue_basah', 'kue_kering', 'minuman', 'makanan_berat', 'lainnya'
);

create type public.kapasitas_rak as enum ('kurang_30', '30_50', 'lebih_50');
create type public.jadwal_setor as enum ('harian', 'mingguan', 'dua_mingguan');

-- ---------------------------------------------------------------------------
-- Fungsi umum
-- ---------------------------------------------------------------------------

create function privat.set_diubah_pada()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.diubah_pada := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Akun
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nama text not null check (char_length(nama) between 1 and 80),
  no_wa text check (no_wa ~ '^\+?[0-9]{8,15}$'),
  -- Kosong bila pengguna belum memilih peran (misalnya daftar lewat penyedia lain).
  peran public.peran_pengguna,
  is_admin boolean not null default false,
  -- Penanda akun demo untuk mode ganti peran dan reset terjadwal.
  is_demo boolean not null default false,
  dibuat_pada timestamptz not null default now(),
  diubah_pada timestamptz not null default now()
);

create trigger profiles_diubah_pada
  before update on public.profiles
  for each row execute function privat.set_diubah_pada();

create function privat.peran_saya()
returns public.peran_pengguna
language sql
stable
security definer
set search_path = ''
as $$
  select p.peran from public.profiles p where p.id = (select auth.uid());
$$;

create function privat.adalah_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.is_admin from public.profiles p where p.id = (select auth.uid())),
    false
  );
$$;

-- Membuat profil saat akun Auth dibuat. Peran dari metadata hanya diterima bila
-- bernilai umkm atau toko; hak admin tidak pernah berasal dari metadata.
create function privat.tangani_pengguna_baru()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_peran public.peran_pengguna;
  v_nama text;
  v_no_wa text;
begin
  if new.raw_user_meta_data ->> 'peran' in ('umkm', 'toko') then
    v_peran := (new.raw_user_meta_data ->> 'peran')::public.peran_pengguna;
  end if;

  v_nama := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'nama'), ''),
    nullif(split_part(new.email, '@', 1), ''),
    'Pengguna'
  );

  -- Nomor yang formatnya salah diabaikan, bukan menggagalkan pendaftaran.
  v_no_wa := new.raw_user_meta_data ->> 'no_wa';
  if v_no_wa is null or v_no_wa !~ '^\+?[0-9]{8,15}$' then
    v_no_wa := null;
  end if;

  insert into public.profiles (id, nama, no_wa, peran)
  values (new.id, left(v_nama, 80), v_no_wa, v_peran);

  return new;
end;
$$;

create trigger pengguna_baru
  after insert on auth.users
  for each row execute function privat.tangani_pengguna_baru();

-- Dipanggil halaman pilih peran. Peran hanya dapat dipilih sekali.
create function public.pilih_peran(p_peran public.peran_pengguna)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
     set peran = p_peran
   where id = (select auth.uid())
     and peran is null;

  if not found then
    raise exception 'Peran sudah dipilih atau sesi tidak valid.' using errcode = 'P0001';
  end if;
end;
$$;

revoke execute on function public.pilih_peran(public.peran_pengguna) from public, anon;
grant execute on function public.pilih_peran(public.peran_pengguna) to authenticated;

-- ---------------------------------------------------------------------------
-- UMKM
-- ---------------------------------------------------------------------------

-- Data UMKM yang boleh terlihat pengguna lain. Alamat hanya sampai kelurahan.
create table public.umkm (
  id uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  nama_usaha text not null check (char_length(nama_usaha) between 2 and 80),
  deskripsi text check (char_length(deskripsi) <= 1000),
  -- Dipakai untuk syarat label Sedang Merintis (usia usaha <= 2 tahun).
  lama_usaha public.lama_usaha not null,
  kelurahan text not null check (char_length(kelurahan) between 2 and 80),
  kecamatan text check (char_length(kecamatan) <= 80),
  kota text not null check (char_length(kota) between 2 and 80),
  foto_path text,
  dibuat_pada timestamptz not null default now(),
  diubah_pada timestamptz not null default now()
);

create trigger umkm_diubah_pada
  before update on public.umkm
  for each row execute function privat.set_diubah_pada();

-- Data UMKM yang hanya dibaca pemiliknya: omzet dan lokasi rumah presisi.
create table public.umkm_privat (
  umkm_id uuid primary key default auth.uid() references public.umkm (id) on delete cascade,
  -- Rentang omzet per bulan, untuk syarat label (<= Rp25 juta).
  rentang_omzet public.rentang_omzet not null,
  alamat text check (char_length(alamat) <= 300),
  -- Titik asal pencarian toko berdasarkan radius.
  lokasi extensions.geography(point, 4326),
  diubah_pada timestamptz not null default now()
);

create trigger umkm_privat_diubah_pada
  before update on public.umkm_privat
  for each row execute function privat.set_diubah_pada();

-- ---------------------------------------------------------------------------
-- Toko terdaftar
-- ---------------------------------------------------------------------------

create table public.toko (
  id uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  nama text not null check (char_length(nama) between 2 and 80),
  jenis public.jenis_toko not null,
  deskripsi text check (char_length(deskripsi) <= 1000),
  alamat text not null check (char_length(alamat) between 5 and 300),
  kelurahan text check (char_length(kelurahan) <= 80),
  kota text not null check (char_length(kota) between 2 and 80),
  -- Pin peta dari pemilik toko.
  lokasi extensions.geography(point, 4326) not null,
  foto_depan_path text,
  menerima_titipan boolean not null default true,
  kategori_diterima public.kategori_produk[] not null default '{}',
  -- Jumlah jenis produk titipan yang dapat dipajang.
  kapasitas_rak public.kapasitas_rak,
  -- Komisi yang biasa diminta toko, hanya informasi bagi UMKM saat mencari toko.
  -- Harga setor yang mengikat tetap berasal dari kontrak.
  komisi_persen smallint check (komisi_persen between 0 and 90),
  jam_buka text check (char_length(jam_buka) <= 120),
  tipe_pengunjung text[] not null default '{}',
  jadwal_setor public.jadwal_setor,
  aturan_retur text check (char_length(aturan_retur) <= 1000),
  -- Diisi sistem (fitur verifikasi lokasi), bukan oleh pemilik toko.
  lokasi_terverifikasi boolean not null default false,
  dibuat_pada timestamptz not null default now(),
  diubah_pada timestamptz not null default now()
);

create index toko_lokasi_idx on public.toko using gist (lokasi);

create trigger toko_diubah_pada
  before update on public.toko
  for each row execute function privat.set_diubah_pada();

-- ---------------------------------------------------------------------------
-- Produk
-- ---------------------------------------------------------------------------

create table public.produk (
  id uuid primary key default gen_random_uuid(),
  umkm_id uuid not null default auth.uid() references public.umkm (id) on delete cascade,
  nama text not null check (char_length(nama) between 2 and 80),
  deskripsi text check (char_length(deskripsi) <= 1000),
  kategori public.kategori_produk not null,
  satuan text not null default 'bungkus' check (char_length(satuan) between 1 and 20),
  foto_path text,
  harga_jual integer not null check (harga_jual > 0),
  harga_setor_standar integer not null
    check (harga_setor_standar > 0 and harga_setor_standar <= harga_jual),
  masa_simpan_hari integer not null check (masa_simpan_hari between 1 and 3650),
  no_pirt text check (char_length(no_pirt) <= 40),
  sertifikat_halal text check (char_length(sertifikat_halal) <= 60),
  -- Produk yang sudah pernah dipakai di kontrak tidak dihapus, cukup dinonaktifkan.
  aktif boolean not null default true,
  dibuat_pada timestamptz not null default now(),
  diubah_pada timestamptz not null default now()
);

create index produk_umkm_idx on public.produk (umkm_id);

create trigger produk_diubah_pada
  before update on public.produk
  for each row execute function privat.set_diubah_pada();

-- Modal (HPP) dipisah agar toko tidak dapat membacanya.
create table public.produk_biaya (
  produk_id uuid primary key references public.produk (id) on delete cascade,
  modal integer not null check (modal >= 0),
  diubah_pada timestamptz not null default now()
);

create trigger produk_biaya_diubah_pada
  before update on public.produk_biaya
  for each row execute function privat.set_diubah_pada();

-- ---------------------------------------------------------------------------
-- Toko mandiri (catatan privat UMKM untuk toko tanpa akun)
-- ---------------------------------------------------------------------------

create table public.toko_mandiri (
  id uuid primary key default gen_random_uuid(),
  umkm_id uuid not null default auth.uid() references public.umkm (id) on delete cascade,
  nama text not null check (char_length(nama) between 2 and 80),
  nama_pemilik text check (char_length(nama_pemilik) <= 80),
  no_wa text check (no_wa ~ '^\+?[0-9]{8,15}$'),
  alamat text check (char_length(alamat) <= 300),
  -- Boleh kosong. Tanpa pin, kunjungan hanya menyimpan posisi tanpa status lokasi.
  lokasi extensions.geography(point, 4326),
  catatan text check (char_length(catatan) <= 1000),
  -- Terisi bila pemilik toko mengklaim profil lewat tautan nota.
  diklaim_toko_id uuid references public.toko (id) on delete set null,
  dibuat_pada timestamptz not null default now(),
  diubah_pada timestamptz not null default now()
);

create index toko_mandiri_umkm_idx on public.toko_mandiri (umkm_id);

create trigger toko_mandiri_diubah_pada
  before update on public.toko_mandiri
  for each row execute function privat.set_diubah_pada();

-- ---------------------------------------------------------------------------
-- Hak akses dan RLS
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.umkm enable row level security;
alter table public.umkm_privat enable row level security;
alter table public.toko enable row level security;
alter table public.produk enable row level security;
alter table public.produk_biaya enable row level security;
alter table public.toko_mandiri enable row level security;

revoke all on public.profiles, public.umkm, public.umkm_privat, public.toko,
  public.produk, public.produk_biaya, public.toko_mandiri
  from anon, authenticated;

-- profiles: hanya pemilik (dan admin). Peran, admin, dan demo tidak dapat diubah pengguna.
grant select on public.profiles to authenticated;
grant update (nama, no_wa) on public.profiles to authenticated;

create policy "profil dibaca pemiliknya atau admin" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select privat.adalah_admin()));

create policy "profil diubah pemiliknya" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- umkm: katalog publik, ditulis pemilik berperan UMKM.
grant select on public.umkm to anon, authenticated;
grant insert (id, nama_usaha, deskripsi, lama_usaha, kelurahan, kecamatan, kota, foto_path)
  on public.umkm to authenticated;
grant update (nama_usaha, deskripsi, lama_usaha, kelurahan, kecamatan, kota, foto_path)
  on public.umkm to authenticated;

create policy "umkm dibaca semua" on public.umkm
  for select to anon, authenticated
  using (true);

create policy "umkm dibuat pemiliknya" on public.umkm
  for insert to authenticated
  with check (id = (select auth.uid()) and (select privat.peran_saya()) = 'umkm');

create policy "umkm diubah pemiliknya" on public.umkm
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- umkm_privat: hanya pemilik.
grant select, insert, update on public.umkm_privat to authenticated;

create policy "umkm privat milik sendiri" on public.umkm_privat
  for all to authenticated
  using (umkm_id = (select auth.uid()))
  with check (umkm_id = (select auth.uid()));

-- toko: katalog publik, ditulis pemilik berperan toko. lokasi_terverifikasi diisi sistem.
grant select on public.toko to anon, authenticated;
grant insert (id, nama, jenis, deskripsi, alamat, kelurahan, kota, lokasi, foto_depan_path,
  menerima_titipan, kategori_diterima, kapasitas_rak, komisi_persen, jam_buka,
  tipe_pengunjung, jadwal_setor, aturan_retur)
  on public.toko to authenticated;
grant update (nama, jenis, deskripsi, alamat, kelurahan, kota, lokasi, foto_depan_path,
  menerima_titipan, kategori_diterima, kapasitas_rak, komisi_persen, jam_buka,
  tipe_pengunjung, jadwal_setor, aturan_retur)
  on public.toko to authenticated;

create policy "toko dibaca semua" on public.toko
  for select to anon, authenticated
  using (true);

create policy "toko dibuat pemiliknya" on public.toko
  for insert to authenticated
  with check (id = (select auth.uid()) and (select privat.peran_saya()) = 'toko');

create policy "toko diubah pemiliknya" on public.toko
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- produk: produk aktif dibaca semua, pemilik membaca semua produknya dan menulisnya.
grant select on public.produk to anon, authenticated;
grant insert (umkm_id, nama, deskripsi, kategori, satuan, foto_path, harga_jual,
  harga_setor_standar, masa_simpan_hari, no_pirt, sertifikat_halal, aktif)
  on public.produk to authenticated;
grant update (nama, deskripsi, kategori, satuan, foto_path, harga_jual,
  harga_setor_standar, masa_simpan_hari, no_pirt, sertifikat_halal, aktif)
  on public.produk to authenticated;
grant delete on public.produk to authenticated;

create policy "produk aktif dibaca semua" on public.produk
  for select to anon, authenticated
  using (aktif or umkm_id = (select auth.uid()));

create policy "produk dibuat pemiliknya" on public.produk
  for insert to authenticated
  with check (umkm_id = (select auth.uid()));

create policy "produk diubah pemiliknya" on public.produk
  for update to authenticated
  using (umkm_id = (select auth.uid()))
  with check (umkm_id = (select auth.uid()));

create policy "produk dihapus pemiliknya" on public.produk
  for delete to authenticated
  using (umkm_id = (select auth.uid()));

-- produk_biaya: hanya pemilik produk.
grant select, insert, update, delete on public.produk_biaya to authenticated;

create policy "modal produk milik sendiri" on public.produk_biaya
  for all to authenticated
  using (exists (
    select 1 from public.produk p
     where p.id = produk_id and p.umkm_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.produk p
     where p.id = produk_id and p.umkm_id = (select auth.uid())
  ));

-- toko_mandiri: hanya UMKM pembuatnya. diklaim_toko_id diisi sistem.
grant select, delete on public.toko_mandiri to authenticated;
grant insert (umkm_id, nama, nama_pemilik, no_wa, alamat, lokasi, catatan)
  on public.toko_mandiri to authenticated;
grant update (nama, nama_pemilik, no_wa, alamat, lokasi, catatan)
  on public.toko_mandiri to authenticated;

create policy "toko mandiri milik sendiri" on public.toko_mandiri
  for all to authenticated
  using (umkm_id = (select auth.uid()))
  with check (umkm_id = (select auth.uid()));

grant all on public.profiles, public.umkm, public.umkm_privat, public.toko,
  public.produk, public.produk_biaya, public.toko_mandiri
  to service_role;
