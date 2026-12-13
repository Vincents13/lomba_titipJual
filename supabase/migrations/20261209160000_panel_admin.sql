-- Panel admin (fitur pelengkap): verifikasi akun, laporan profil, dan pengaturan.
-- Keputusan pemilik 9 Des 2026:
--   - Verifikasi memeriksa nomor WhatsApp, alamat, dan foto KTP. Hasilnya hanya lencana
--     Terverifikasi; akun yang belum diverifikasi tetap dapat bertransaksi.
--   - Foto KTP disimpan privat (pemilik dan admin) dan dihapus begitu admin memutuskan.
--     NIK tidak diketik ulang ke database.
--   - Pengguna yang masuk dapat melaporkan profil UMKM/toko. Terlapor tidak melihat laporan
--     maupun pelapornya.
--   - Tidak ada akun admin demo. Admin dibuat lewat SQL (lihat README).

-- ---------------------------------------------------------------------------
-- Lencana terverifikasi (dibaca publik, hanya diisi fungsi admin)
-- ---------------------------------------------------------------------------

alter table public.umkm add column terverifikasi_pada timestamptz;
alter table public.toko add column terverifikasi_pada timestamptz;
-- Kolom baru tidak masuk daftar grant update per kolom, jadi pengguna tidak dapat mengisinya.

-- Jejak tindakan admin agar setiap perubahan bisa ditelusuri.
create table public.log_admin (
  id bigint generated always as identity primary key,
  admin_id uuid references public.profiles (id) on delete set null,
  aksi text not null check (char_length(aksi) between 1 and 60),
  sasaran text check (char_length(sasaran) <= 200),
  rincian jsonb not null default '{}',
  dibuat_pada timestamptz not null default now()
);

create index log_admin_waktu_idx on public.log_admin (dibuat_pada desc);

-- ---------------------------------------------------------------------------
-- Verifikasi akun
-- ---------------------------------------------------------------------------

create type public.status_verifikasi as enum ('menunggu', 'disetujui', 'ditolak');

create table public.verifikasi_akun (
  id uuid primary key default gen_random_uuid(),
  pengguna_id uuid not null references public.profiles (id) on delete cascade,
  status public.status_verifikasi not null default 'menunggu',
  -- Path di bucket ktp. Dikosongkan saat diputuskan karena fotonya dihapus.
  ktp_path text check (ktp_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$'),
  -- Salinan data saat diajukan, yang diperiksa admin.
  no_wa text not null check (char_length(no_wa) <= 20),
  alamat text not null check (char_length(alamat) <= 400),
  diajukan_pada timestamptz not null default now(),
  diputuskan_pada timestamptz,
  diputuskan_oleh uuid references public.profiles (id) on delete set null,
  alasan_tolak text check (char_length(alasan_tolak) <= 500),
  check ((status = 'menunggu') = (diputuskan_pada is null)),
  check (status = 'menunggu' or ktp_path is null)
);

create unique index verifikasi_satu_menunggu on public.verifikasi_akun (pengguna_id)
  where status = 'menunggu';
create index verifikasi_status_idx on public.verifikasi_akun (status, diajukan_pada);

-- Bucket privat untuk foto KTP: <id pengguna>/<uuid>.<ext>.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ktp', 'ktp', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "ktp diunggah pemiliknya" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'ktp' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "ktp dibaca pemilik atau admin" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'ktp'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select privat.adalah_admin()))
  );

create policy "ktp dihapus pemilik atau admin" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'ktp'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select privat.adalah_admin()))
  );

-- ---------------------------------------------------------------------------
-- Laporan profil
-- ---------------------------------------------------------------------------

create type public.alasan_laporan as enum (
  'alamat_salah', 'tutup_permanen', 'data_palsu', 'perilaku_buruk', 'lainnya'
);
create type public.status_laporan as enum ('baru', 'ditindaklanjuti', 'diabaikan');

create table public.laporan (
  id uuid primary key default gen_random_uuid(),
  pelapor_id uuid not null references public.profiles (id) on delete cascade,
  terlapor_id uuid not null references public.profiles (id) on delete cascade,
  alasan public.alasan_laporan not null,
  catatan text check (char_length(catatan) <= 500),
  status public.status_laporan not null default 'baru',
  dibuat_pada timestamptz not null default now(),
  ditangani_pada timestamptz,
  ditangani_oleh uuid references public.profiles (id) on delete set null,
  catatan_admin text check (char_length(catatan_admin) <= 500),
  check (pelapor_id <> terlapor_id),
  check ((status = 'baru') = (ditangani_pada is null))
);

-- Satu laporan terbuka per pasangan pelapor-terlapor, agar tidak bisa dibanjiri.
create unique index laporan_satu_terbuka on public.laporan (pelapor_id, terlapor_id)
  where status = 'baru';
create index laporan_status_idx on public.laporan (status, dibuat_pada desc);

-- ---------------------------------------------------------------------------
-- Hak akses. Semua perubahan lewat fungsi di bawah.
-- ---------------------------------------------------------------------------

alter table public.verifikasi_akun enable row level security;
alter table public.laporan enable row level security;
alter table public.log_admin enable row level security;

revoke all on public.verifikasi_akun, public.laporan, public.log_admin from anon, authenticated;
grant select on public.verifikasi_akun, public.laporan, public.log_admin to authenticated;

create policy "verifikasi dibaca pemilik atau admin" on public.verifikasi_akun
  for select to authenticated
  using (pengguna_id = (select auth.uid()) or (select privat.adalah_admin()));

create policy "laporan dibaca pelapor atau admin" on public.laporan
  for select to authenticated
  using (pelapor_id = (select auth.uid()) or (select privat.adalah_admin()));

create policy "log dibaca admin" on public.log_admin
  for select to authenticated
  using ((select privat.adalah_admin()));

-- Pengaturan hanya diubah lewat ubah_pengaturan (dengan validasi), bukan update langsung.
revoke update on public.pengaturan from authenticated;
alter table public.pengaturan add column diubah_oleh uuid references public.profiles (id) on delete set null;

-- ---------------------------------------------------------------------------
-- Pembantu
-- ---------------------------------------------------------------------------

create function privat.wajib_admin()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not coalesce((select privat.adalah_admin()), false) then
    raise exception 'Hanya admin yang dapat melakukan ini.' using errcode = '42501';
  end if;
  return (select auth.uid());
end;
$$;

create function privat.kabari_admin(p_jenis text, p_judul text, p_isi text, p_tautan text)
returns void
language sql
security definer
set search_path = ''
as $$
  select privat.kirim_notifikasi(p.id, p_jenis, p_judul, p_isi, p_tautan)
    from public.profiles p where p.is_admin;
$$;

create function privat.jalur_akun(p_pengguna uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case p.peran when 'toko' then '/toko/akun' else '/umkm/akun' end
    from public.profiles p where p.id = p_pengguna;
$$;

-- ---------------------------------------------------------------------------
-- Verifikasi: pengguna mengajukan, admin memutuskan atau mencabut
-- ---------------------------------------------------------------------------

create function public.ajukan_verifikasi(p_ktp_path text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
  v_profil public.profiles;
  v_alamat text;
  v_sudah timestamptz;
  v_id uuid;
begin
  select * into v_profil from public.profiles where id = v_saya;
  if v_profil.peran is null then
    raise exception 'Lengkapi profil usaha atau toko dulu.' using errcode = '42501';
  end if;
  if v_profil.no_wa is null then
    raise exception 'Isi nomor WhatsApp di profil dulu.' using errcode = '22023';
  end if;

  if v_profil.peran = 'toko' then
    select t.terverifikasi_pada, concat_ws(', ', t.alamat, t.kelurahan, t.kota)
      into v_sudah, v_alamat from public.toko t where t.id = v_saya;
  else
    select u.terverifikasi_pada, concat_ws(', ', up.alamat, u.kelurahan, u.kecamatan, u.kota)
      into v_sudah, v_alamat
      from public.umkm u left join public.umkm_privat up on up.umkm_id = u.id
     where u.id = v_saya;
  end if;
  if v_alamat is null then
    raise exception 'Lengkapi profil usaha atau toko dulu.' using errcode = '42501';
  end if;
  if v_sudah is not null then
    raise exception 'Akun sudah terverifikasi.' using errcode = '22023';
  end if;

  if p_ktp_path is null or split_part(p_ktp_path, '/', 1) <> v_saya::text
     or not exists (select 1 from storage.objects o where o.bucket_id = 'ktp' and o.name = p_ktp_path) then
    raise exception 'Foto KTP belum terunggah.' using errcode = '22023';
  end if;

  begin
    insert into public.verifikasi_akun (pengguna_id, ktp_path, no_wa, alamat)
    values (v_saya, p_ktp_path, v_profil.no_wa, v_alamat)
    returning id into v_id;
  exception when unique_violation then
    raise exception 'Permintaan verifikasi sebelumnya masih diperiksa admin.' using errcode = '22023';
  end;

  perform privat.kabari_admin('verifikasi_baru', 'Permintaan verifikasi baru',
    v_profil.nama || ' mengajukan verifikasi akun.', '/admin/verifikasi');
  return v_id;
end;
$$;

-- Mengembalikan path foto KTP agar server menghapusnya dari Storage.
create function public.putuskan_verifikasi(p_id uuid, p_setuju boolean, p_alasan text default null)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := privat.wajib_admin();
  v public.verifikasi_akun;
  v_alasan text := nullif(trim(p_alasan), '');
begin
  select * into v from public.verifikasi_akun where id = p_id for update;
  if not found then
    raise exception 'Permintaan verifikasi tidak ditemukan.' using errcode = 'P0002';
  end if;
  if v.status <> 'menunggu' then
    raise exception 'Permintaan ini sudah diputuskan.' using errcode = '22023';
  end if;
  if not p_setuju and v_alasan is null then
    raise exception 'Tulis alasan penolakan agar pengguna tahu yang harus diperbaiki.' using errcode = '22023';
  end if;

  update public.verifikasi_akun
     set status = case when p_setuju then 'disetujui' else 'ditolak' end::public.status_verifikasi,
         diputuskan_pada = now(), diputuskan_oleh = v_admin,
         alasan_tolak = case when p_setuju then null else v_alasan end,
         ktp_path = null
   where id = p_id;

  if p_setuju then
    update public.umkm set terverifikasi_pada = now() where id = v.pengguna_id;
    update public.toko set terverifikasi_pada = now() where id = v.pengguna_id;
    perform privat.kirim_notifikasi(v.pengguna_id, 'verifikasi_disetujui', 'Akun terverifikasi',
      'Lencana Terverifikasi kini tampil di profilmu. Foto KTP sudah dihapus.',
      privat.jalur_akun(v.pengguna_id) || '/verifikasi');
  else
    perform privat.kirim_notifikasi(v.pengguna_id, 'verifikasi_ditolak', 'Verifikasi belum disetujui',
      v_alasan || ' Foto KTP sudah dihapus; kamu bisa mengajukan lagi.',
      privat.jalur_akun(v.pengguna_id) || '/verifikasi');
  end if;

  insert into public.log_admin (admin_id, aksi, sasaran, rincian)
  values (v_admin, case when p_setuju then 'verifikasi_setuju' else 'verifikasi_tolak' end,
          v.pengguna_id::text, jsonb_build_object('alasan', v_alasan));
  return v.ktp_path;
end;
$$;

create function public.cabut_verifikasi(p_pengguna_id uuid, p_alasan text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := privat.wajib_admin();
  v_alasan text := nullif(trim(p_alasan), '');
begin
  if v_alasan is null then
    raise exception 'Tulis alasan pencabutan.' using errcode = '22023';
  end if;
  update public.umkm set terverifikasi_pada = null where id = p_pengguna_id and terverifikasi_pada is not null;
  update public.toko set terverifikasi_pada = null where id = p_pengguna_id and terverifikasi_pada is not null;
  perform privat.kirim_notifikasi(p_pengguna_id, 'verifikasi_dicabut', 'Lencana Terverifikasi dicabut',
    v_alasan, privat.jalur_akun(p_pengguna_id) || '/verifikasi');
  insert into public.log_admin (admin_id, aksi, sasaran, rincian)
  values (v_admin, 'verifikasi_cabut', p_pengguna_id::text, jsonb_build_object('alasan', v_alasan));
end;
$$;

-- ---------------------------------------------------------------------------
-- Laporan
-- ---------------------------------------------------------------------------

create function public.laporkan_profil(p_terlapor_id uuid, p_alasan public.alasan_laporan, p_catatan text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
  v_catatan text := nullif(trim(p_catatan), '');
  v_id uuid;
begin
  if (select p.peran from public.profiles p where p.id = v_saya) is null then
    raise exception 'Masuk dengan akun UMKM atau toko untuk melapor.' using errcode = '42501';
  end if;
  if p_terlapor_id = v_saya then
    raise exception 'Tidak bisa melaporkan profil sendiri.' using errcode = '22023';
  end if;
  if not exists (select 1 from public.umkm where id = p_terlapor_id)
     and not exists (select 1 from public.toko where id = p_terlapor_id) then
    raise exception 'Profil yang dilaporkan tidak ditemukan.' using errcode = 'P0002';
  end if;
  if p_alasan = 'lainnya' and v_catatan is null then
    raise exception 'Jelaskan masalahnya di catatan.' using errcode = '22023';
  end if;

  begin
    insert into public.laporan (pelapor_id, terlapor_id, alasan, catatan)
    values (v_saya, p_terlapor_id, p_alasan, v_catatan)
    returning id into v_id;
  exception when unique_violation then
    raise exception 'Laporanmu untuk profil ini masih diperiksa admin.' using errcode = '22023';
  end;

  perform privat.kabari_admin('laporan_baru', 'Laporan profil baru',
    coalesce((select nama_usaha from public.umkm where id = p_terlapor_id),
             (select nama from public.toko where id = p_terlapor_id)) || ' dilaporkan.',
    '/admin/laporan');
  return v_id;
end;
$$;

create function public.tangani_laporan(p_id uuid, p_status public.status_laporan, p_catatan text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := privat.wajib_admin();
  v public.laporan;
begin
  if p_status = 'baru' then
    raise exception 'Pilih Ditindaklanjuti atau Diabaikan.' using errcode = '22023';
  end if;
  select * into v from public.laporan where id = p_id for update;
  if not found then
    raise exception 'Laporan tidak ditemukan.' using errcode = 'P0002';
  end if;
  if v.status <> 'baru' then
    raise exception 'Laporan ini sudah ditangani.' using errcode = '22023';
  end if;

  update public.laporan
     set status = p_status, ditangani_pada = now(), ditangani_oleh = v_admin,
         catatan_admin = nullif(trim(p_catatan), '')
   where id = p_id;

  perform privat.kirim_notifikasi(v.pelapor_id, 'laporan_ditangani',
    case p_status when 'ditindaklanjuti' then 'Laporanmu sudah ditindaklanjuti'
                  else 'Laporanmu sudah diperiksa' end,
    nullif(trim(p_catatan), ''), null);
  insert into public.log_admin (admin_id, aksi, sasaran, rincian)
  values (v_admin, 'laporan_' || p_status::text, v.terlapor_id::text,
          jsonb_build_object('laporan_id', p_id, 'catatan', nullif(trim(p_catatan), '')));
end;
$$;

-- ---------------------------------------------------------------------------
-- Pengaturan dengan validasi per kunci
-- ---------------------------------------------------------------------------

create function public.ubah_pengaturan(p_kunci text, p_nilai jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := privat.wajib_admin();
  v_lama jsonb;
  v_angka integer;
  v_min integer;
  v_maks integer;
  v_batas_lunas integer;
begin
  select nilai into v_lama from public.pengaturan where kunci = p_kunci for update;
  if not found then
    raise exception 'Pengaturan tidak dikenal.' using errcode = 'P0002';
  end if;

  -- Angka bulat dengan batas wajar.
  select b.minimal, b.maksimal into v_min, v_maks
    from (values
      ('label_toko_aktif_kurang_dari', 1, 100), ('label_syarat_minimal', 1, 3),
      ('label_masa_hari', 1, 365), ('toko_aktif_hari', 1, 365),
      ('lunas_otomatis_hari', 2, 60), ('gps_radius_m', 10, 5000),
      ('gps_akurasi_maks_m', 5, 1000), ('reputasi_periode_hari', 7, 730),
      ('reputasi_minimal_nota', 1, 100), ('tautan_nota_berlaku_hari', 1, 365),
      ('jatuh_tempo_pengingat_hari', 0, 14), ('kedaluwarsa_peringatan_hari', 0, 30)
    ) as b (kunci, minimal, maksimal)
   where b.kunci = p_kunci;

  if v_min is not null then
    if jsonb_typeof(p_nilai) <> 'number' or (p_nilai #>> '{}') !~ '^[0-9]+$' then
      raise exception 'Isi dengan angka bulat.' using errcode = '22023';
    end if;
    v_angka := (p_nilai #>> '{}')::integer;
    if v_angka < v_min or v_angka > v_maks then
      raise exception 'Isi angka %–%.', v_min, v_maks using errcode = '22023';
    end if;
    if p_kunci = 'lunas_otomatis_hari' and exists (
      select 1 from public.pengaturan p, jsonb_array_elements_text(p.nilai) h
       where p.kunci = 'pengingat_lunas_hari' and h::integer >= v_angka) then
      raise exception 'Batas lunas otomatis harus lebih besar dari hari pengingat.' using errcode = '22023';
    end if;

  elsif p_kunci = 'pengingat_lunas_hari' then
    select (p.nilai #>> '{}')::integer into v_batas_lunas from public.pengaturan p where p.kunci = 'lunas_otomatis_hari';
    if jsonb_typeof(p_nilai) <> 'array' or jsonb_array_length(p_nilai) not between 1 and 5
       or exists (select 1 from jsonb_array_elements(p_nilai) e
                   where jsonb_typeof(e) <> 'number' or (e #>> '{}') !~ '^[0-9]+$'
                      or (e #>> '{}')::integer < 1 or (e #>> '{}')::integer >= v_batas_lunas)
       or (select count(distinct e) from jsonb_array_elements(p_nilai) e) <> jsonb_array_length(p_nilai) then
      raise exception 'Isi 1–5 hari berbeda, masing-masing antara 1 dan % (sebelum lunas otomatis).', v_batas_lunas - 1
        using errcode = '22023';
    end if;
    p_nilai := (select jsonb_agg(e order by (e #>> '{}')::integer) from jsonb_array_elements(p_nilai) e);

  elsif p_kunci in ('label_lama_usaha', 'label_rentang_omzet') then
    if jsonb_typeof(p_nilai) <> 'array' or jsonb_array_length(p_nilai) = 0
       or exists (
         select 1 from jsonb_array_elements_text(p_nilai) e
          where e not in (select unnest(case p_kunci
                            when 'label_lama_usaha' then enum_range(null::public.lama_usaha)::text[]
                            else enum_range(null::public.rentang_omzet)::text[] end))) then
      raise exception 'Pilih minimal satu pilihan yang tersedia.' using errcode = '22023';
    end if;

  elsif p_kunci = 'aturan_retur_bawaan' then
    if jsonb_typeof(p_nilai) <> 'string' or char_length(trim(p_nilai #>> '{}')) not between 5 and 1000 then
      raise exception 'Isi aturan retur 5–1000 huruf.' using errcode = '22023';
    end if;
    p_nilai := to_jsonb(trim(p_nilai #>> '{}'));

  else
    raise exception 'Pengaturan ini tidak dapat diubah dari panel.' using errcode = '22023';
  end if;

  if p_nilai = v_lama then
    return;
  end if;

  update public.pengaturan set nilai = p_nilai, diubah_oleh = v_admin, diubah_pada = now() where kunci = p_kunci;
  insert into public.log_admin (admin_id, aksi, sasaran, rincian)
  values (v_admin, 'ubah_pengaturan', p_kunci, jsonb_build_object('dari', v_lama, 'menjadi', p_nilai));
end;
$$;

revoke execute on function
  privat.wajib_admin(), privat.kabari_admin(text, text, text, text), privat.jalur_akun(uuid)
from public, anon, authenticated;

revoke execute on function
  public.ajukan_verifikasi(text), public.putuskan_verifikasi(uuid, boolean, text),
  public.cabut_verifikasi(uuid, text),
  public.laporkan_profil(uuid, public.alasan_laporan, text),
  public.tangani_laporan(uuid, public.status_laporan, text),
  public.ubah_pengaturan(text, jsonb)
from public, anon;

grant execute on function
  public.ajukan_verifikasi(text), public.putuskan_verifikasi(uuid, boolean, text),
  public.cabut_verifikasi(uuid, text),
  public.laporkan_profil(uuid, public.alasan_laporan, text),
  public.tangani_laporan(uuid, public.status_laporan, text),
  public.ubah_pengaturan(text, jsonb)
to authenticated;

-- Akun demo sudah terverifikasi, agar lencana tampil di demo tanpa mengunggah KTP.
update public.umkm set terverifikasi_pada = now()
 where id in (select id from public.profiles where is_demo);
update public.toko set terverifikasi_pada = now()
 where id in (select id from public.profiles where is_demo);
