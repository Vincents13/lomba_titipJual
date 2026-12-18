-- Keputusan pemilik 15 Des 2026:
-- 1. Verifikasi akun meminta NIK dan nama sesuai KTP selain foto KTP. NIK lengkap hanya dibaca
--    pemilik dan admin selama diperiksa; setelah diputuskan disamarkan menjadi 4 digit terakhir.
-- 2. Pusat bantuan punya chat dengan CS: pengguna menulis, admin membalas dari panel admin.

-- ---------------------------------------------------------------------------
-- 1. NIK pada verifikasi akun
-- ---------------------------------------------------------------------------

alter table public.verifikasi_akun
  add column nik text check (nik ~ '^[0-9]{16}$' or nik ~ '^\*{12}[0-9]{4}$'),
  add column nama_ktp text check (char_length(nama_ktp) between 2 and 100);

-- Permintaan lama (sebelum migrasi ini) tidak punya NIK; permintaan baru wajib lengkap selama menunggu.
alter table public.verifikasi_akun
  add constraint verifikasi_nik_disamarkan check (status = 'menunggu' or nik is null or nik !~ '^[0-9]{16}$');

drop function public.ajukan_verifikasi(text);

create function public.ajukan_verifikasi(p_ktp_path text, p_nik text, p_nama_ktp text)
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
  v_nik text := regexp_replace(coalesce(p_nik, ''), '\s', '', 'g');
  v_nama text := nullif(trim(p_nama_ktp), '');
begin
  select * into v_profil from public.profiles where id = v_saya;
  if v_profil.peran is null then
    raise exception 'Lengkapi profil usaha atau toko dulu.' using errcode = '42501';
  end if;
  if v_profil.no_wa is null then
    raise exception 'Isi nomor WhatsApp di profil dulu.' using errcode = '22023';
  end if;

  -- NIK: 16 angka, dua digit pertama kode provinsi (11–94), tidak semuanya angka yang sama.
  if v_nik !~ '^[0-9]{16}$' or left(v_nik, 2)::integer not between 11 and 94 or v_nik ~ '^(.)\1{15}$' then
    raise exception 'NIK harus 16 angka sesuai KTP.' using errcode = '22023';
  end if;
  if v_nama is null or char_length(v_nama) not between 2 and 100 then
    raise exception 'Tulis nama lengkap sesuai KTP.' using errcode = '22023';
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
    insert into public.verifikasi_akun (pengguna_id, ktp_path, no_wa, alamat, nik, nama_ktp)
    values (v_saya, p_ktp_path, v_profil.no_wa, v_alamat, v_nik, v_nama)
    returning id into v_id;
  exception when unique_violation then
    raise exception 'Permintaan verifikasi sebelumnya masih diperiksa admin.' using errcode = '22023';
  end;

  perform privat.kabari_admin('verifikasi_baru', 'Permintaan verifikasi baru',
    v_profil.nama || ' mengajukan verifikasi akun.', '/admin/verifikasi');
  return v_id;
end;
$$;

-- Sama seperti sebelumnya, ditambah penyamaran NIK saat diputuskan.
create or replace function public.putuskan_verifikasi(p_id uuid, p_setuju boolean, p_alasan text default null)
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
         ktp_path = null,
         nik = case when nik is not null then repeat('*', 12) || right(nik, 4) end
   where id = p_id;

  if p_setuju then
    update public.umkm set terverifikasi_pada = now() where id = v.pengguna_id;
    update public.toko set terverifikasi_pada = now() where id = v.pengguna_id;
    perform privat.kirim_notifikasi(v.pengguna_id, 'verifikasi_disetujui', 'Akun terverifikasi',
      'Lencana Terverifikasi kini tampil di profilmu. Foto KTP sudah dihapus dan NIK disamarkan.',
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

revoke execute on function public.ajukan_verifikasi(text, text, text) from public, anon;
grant execute on function public.ajukan_verifikasi(text, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Chat pusat bantuan (pengguna ↔ CS/admin)
-- ---------------------------------------------------------------------------

-- Percakapan per topik, seperti "Pertanyaanku" di pusat bantuan marketplace. Status:
--   menunggu = pesan pengguna belum dibalas CS, dibalas = CS sudah membalas,
--   selesai  = ditutup admin atau pengguna; pertanyaan baru memakai percakapan baru.
create table public.percakapan_bantuan (
  id uuid primary key default gen_random_uuid(),
  pengguna_id uuid not null references public.profiles (id) on delete cascade,
  topik text not null check (topik in ('tagihan', 'titip', 'akun', 'laporan', 'lainnya')),
  status text not null default 'menunggu' check (status in ('menunggu', 'dibalas', 'selesai')),
  dibuat_pada timestamptz not null default now(),
  diubah_pada timestamptz not null default now(),
  selesai_pada timestamptz
);

create index percakapan_bantuan_pengguna_idx on public.percakapan_bantuan (pengguna_id, diubah_pada desc);
create index percakapan_bantuan_status_idx on public.percakapan_bantuan (status, diubah_pada desc);

-- dari_admin = true untuk balasan CS.
create table public.pesan_bantuan (
  id uuid primary key default gen_random_uuid(),
  percakapan_id uuid not null references public.percakapan_bantuan (id) on delete cascade,
  pengguna_id uuid not null references public.profiles (id) on delete cascade,
  dari_admin boolean not null default false,
  pengirim_id uuid references public.profiles (id) on delete set null,
  -- Pesan boleh berisi teks, lampiran (gambar/video), atau keduanya.
  isi text not null default '' check (char_length(isi) <= 2000),
  lampiran_path text,
  lampiran_jenis text check (lampiran_jenis in ('gambar', 'video')),
  dibuat_pada timestamptz not null default now(),
  dibaca_pada timestamptz,
  constraint pesan_bantuan_ada_isi check (char_length(isi) >= 1 or lampiran_path is not null),
  constraint pesan_bantuan_lampiran_lengkap check ((lampiran_path is null) = (lampiran_jenis is null))
);

create index pesan_bantuan_percakapan_idx on public.pesan_bantuan (percakapan_id, dibuat_pada);
create index pesan_bantuan_pengguna_idx on public.pesan_bantuan (pengguna_id, dibuat_pada);
create index pesan_bantuan_belum_dibaca_idx on public.pesan_bantuan (dari_admin, dibaca_pada)
  where dibaca_pada is null;

alter table public.percakapan_bantuan enable row level security;
alter table public.pesan_bantuan enable row level security;
revoke all on public.percakapan_bantuan, public.pesan_bantuan from anon, authenticated;
grant select on public.percakapan_bantuan, public.pesan_bantuan to authenticated;

create policy "percakapan bantuan dibaca pemilik atau admin" on public.percakapan_bantuan
  for select to authenticated
  using (pengguna_id = (select auth.uid()) or (select privat.adalah_admin()));

create policy "pesan bantuan dibaca pemilik percakapan atau admin" on public.pesan_bantuan
  for select to authenticated
  using (pengguna_id = (select auth.uid()) or (select privat.adalah_admin()));

-- Chat CS tampil langsung (Supabase Realtime). RLS di atas tetap berlaku: pengguna hanya menerima
-- pesan dari percakapannya sendiri.
alter publication supabase_realtime add table public.pesan_bantuan;

-- Lampiran chat CS: gambar maks. 5 MB atau video maks. 20 MB (batas bucket 20 MB, batas gambar
-- dicek aplikasi). Pengirim mengunggah ke folder id-nya sendiri. Yang boleh melihat: pengunggah,
-- admin, dan pemilik percakapan tempat lampiran itu dikirim.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lampiran-bantuan', 'lampiran-bantuan', false, 20971520,
  array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm', 'video/quicktime'])
on conflict (id) do nothing;

create policy "lampiran bantuan: unggah ke folder sendiri" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'lampiran-bantuan' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "lampiran bantuan: lihat" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'lampiran-bantuan' and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select privat.adalah_admin())
      or exists (select 1 from public.pesan_bantuan pb
                  where pb.lampiran_path = storage.objects.name and pb.pengguna_id = (select auth.uid()))
    )
  );

-- Lampiran harus berkas yang sudah diunggah pengirim ke foldernya sendiri di bucket lampiran-bantuan.
create function privat.cek_lampiran_bantuan(p_path text, p_jenis text, p_pengirim uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_path is null and p_jenis is null then
    return;
  end if;
  if p_path is null or p_jenis is null or p_jenis not in ('gambar', 'video') then
    raise exception 'Lampiran tidak lengkap.' using errcode = '22023';
  end if;
  if split_part(p_path, '/', 1) <> p_pengirim::text or split_part(p_path, '/', 2) = '' or p_path like '%..%' then
    raise exception 'Lampiran bukan milikmu.' using errcode = '42501';
  end if;
  if not exists (select 1 from storage.objects o where o.bucket_id = 'lampiran-bantuan' and o.name = p_path) then
    raise exception 'Lampiran tidak ditemukan. Unggah ulang.' using errcode = '22023';
  end if;
end;
$$;

revoke execute on function privat.cek_lampiran_bantuan(text, text, uuid) from public, anon, authenticated;

-- Batas anti-spam bersama: 20 pesan per 10 menit per pengguna.
create function privat.cek_batas_pesan_bantuan(p_pengguna uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.pesan_bantuan
       where pengguna_id = p_pengguna and not dari_admin and dibuat_pada > now() - interval '10 minutes') >= 20 then
    raise exception 'Terlalu banyak pesan. Tunggu beberapa menit, CS akan membalas.' using errcode = 'P0001';
  end if;
end;
$$;

-- Pengguna memulai percakapan baru dengan topik dan pesan pertama. Paling banyak 5 yang belum selesai.
create function public.mulai_percakapan_bantuan(
  p_topik text, p_isi text, p_lampiran_path text default null, p_lampiran_jenis text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
  v_isi text := coalesce(trim(p_isi), '');
  v_id uuid;
  v_nama text;
begin
  if v_saya is null then
    raise exception 'Masuk dulu untuk menghubungi CS.' using errcode = '42501';
  end if;
  if p_topik is null or p_topik not in ('tagihan', 'titip', 'akun', 'laporan', 'lainnya') then
    raise exception 'Pilih topik pertanyaan.' using errcode = '22023';
  end if;
  if (v_isi = '' and p_lampiran_path is null) or char_length(v_isi) > 2000 then
    raise exception 'Tulis pesan (paling panjang 2.000 huruf) atau lampirkan foto/video.' using errcode = '22023';
  end if;
  perform privat.cek_lampiran_bantuan(p_lampiran_path, p_lampiran_jenis, v_saya);
  if (select count(*) from public.percakapan_bantuan where pengguna_id = v_saya and status <> 'selesai') >= 5 then
    raise exception 'Masih ada 5 pertanyaan yang belum selesai. Lanjutkan salah satunya.' using errcode = 'P0001';
  end if;
  perform privat.cek_batas_pesan_bantuan(v_saya);

  insert into public.percakapan_bantuan (pengguna_id, topik) values (v_saya, p_topik) returning id into v_id;
  insert into public.pesan_bantuan (percakapan_id, pengguna_id, dari_admin, pengirim_id, isi, lampiran_path, lampiran_jenis)
  values (v_id, v_saya, false, v_saya, v_isi, p_lampiran_path, p_lampiran_jenis);

  select nama into v_nama from public.profiles where id = v_saya;
  perform privat.kabari_admin('bantuan_baru', 'Pertanyaan baru ke CS',
    coalesce(v_nama, 'Pengguna') || ': ' || coalesce(nullif(left(v_isi, 120), ''), '(lampiran)'), '/admin/bantuan/' || v_id);
  return v_id;
end;
$$;

-- Pengguna menambah pesan ke percakapannya sendiri yang belum selesai.
create function public.kirim_pesan_bantuan(
  p_percakapan_id uuid, p_isi text, p_lampiran_path text default null, p_lampiran_jenis text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
  v_isi text := coalesce(trim(p_isi), '');
  v_c public.percakapan_bantuan;
  v_id uuid;
  v_nama text;
begin
  if v_saya is null then
    raise exception 'Masuk dulu untuk menghubungi CS.' using errcode = '42501';
  end if;
  select * into v_c from public.percakapan_bantuan where id = p_percakapan_id for update;
  if not found or v_c.pengguna_id <> v_saya then
    raise exception 'Percakapan tidak ditemukan.' using errcode = 'P0002';
  end if;
  if v_c.status = 'selesai' then
    raise exception 'Percakapan ini sudah selesai. Mulai pertanyaan baru bila masih perlu bantuan.' using errcode = 'P0001';
  end if;
  if (v_isi = '' and p_lampiran_path is null) or char_length(v_isi) > 2000 then
    raise exception 'Tulis pesan (paling panjang 2.000 huruf) atau lampirkan foto/video.' using errcode = '22023';
  end if;
  perform privat.cek_lampiran_bantuan(p_lampiran_path, p_lampiran_jenis, v_saya);
  perform privat.cek_batas_pesan_bantuan(v_saya);

  insert into public.pesan_bantuan (percakapan_id, pengguna_id, dari_admin, pengirim_id, isi, lampiran_path, lampiran_jenis)
  values (v_c.id, v_saya, false, v_saya, v_isi, p_lampiran_path, p_lampiran_jenis)
  returning id into v_id;
  update public.percakapan_bantuan set status = 'menunggu', diubah_pada = now() where id = v_c.id;

  -- Kabari admin hanya untuk pesan pertama yang belum dibaca, supaya notifikasi tidak menumpuk.
  if (select count(*) from public.pesan_bantuan
       where percakapan_id = v_c.id and not dari_admin and dibaca_pada is null) = 1 then
    select nama into v_nama from public.profiles where id = v_saya;
    perform privat.kabari_admin('bantuan_baru', 'Pesan baru ke CS',
      coalesce(v_nama, 'Pengguna') || ': ' || coalesce(nullif(left(v_isi, 120), ''), '(lampiran)'), '/admin/bantuan/' || v_c.id);
  end if;
  return v_id;
end;
$$;

-- Admin membalas; pesan pengguna di percakapan itu ditandai dibaca dan status menjadi dibalas.
create function public.balas_pesan_bantuan(
  p_percakapan_id uuid, p_isi text, p_lampiran_path text default null, p_lampiran_jenis text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := privat.wajib_admin();
  v_isi text := coalesce(trim(p_isi), '');
  v_c public.percakapan_bantuan;
  v_id uuid;
begin
  if (v_isi = '' and p_lampiran_path is null) or char_length(v_isi) > 2000 then
    raise exception 'Tulis balasan (paling panjang 2.000 huruf) atau lampirkan foto/video.' using errcode = '22023';
  end if;
  perform privat.cek_lampiran_bantuan(p_lampiran_path, p_lampiran_jenis, v_admin);
  select * into v_c from public.percakapan_bantuan where id = p_percakapan_id for update;
  if not found then
    raise exception 'Percakapan tidak ditemukan.' using errcode = 'P0002';
  end if;
  if v_c.status = 'selesai' then
    raise exception 'Percakapan sudah selesai.' using errcode = 'P0001';
  end if;

  update public.pesan_bantuan set dibaca_pada = now()
   where percakapan_id = v_c.id and not dari_admin and dibaca_pada is null;
  insert into public.pesan_bantuan (percakapan_id, pengguna_id, dari_admin, pengirim_id, isi, lampiran_path, lampiran_jenis)
  values (v_c.id, v_c.pengguna_id, true, v_admin, v_isi, p_lampiran_path, p_lampiran_jenis)
  returning id into v_id;
  update public.percakapan_bantuan set status = 'dibalas', diubah_pada = now() where id = v_c.id;

  perform privat.kirim_notifikasi(v_c.pengguna_id, 'bantuan_dibalas', 'CS membalas pertanyaanmu',
    coalesce(nullif(left(v_isi, 160), ''), 'CS mengirim lampiran.'), '/bantuan/chat/' || v_c.id);
  return v_id;
end;
$$;

-- Admin atau pemilik menandai percakapan selesai. Bila admin yang menutup, pengguna dikabari.
create function public.selesaikan_percakapan_bantuan(p_percakapan_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
  v_admin boolean := (select privat.adalah_admin());
  v_c public.percakapan_bantuan;
begin
  if v_saya is null then
    raise exception 'Masuk dulu.' using errcode = '42501';
  end if;
  select * into v_c from public.percakapan_bantuan where id = p_percakapan_id for update;
  if not found or (v_c.pengguna_id <> v_saya and not v_admin) then
    raise exception 'Percakapan tidak ditemukan.' using errcode = 'P0002';
  end if;
  if v_c.status = 'selesai' then
    return;
  end if;
  update public.percakapan_bantuan set status = 'selesai', selesai_pada = now(), diubah_pada = now()
   where id = v_c.id;
  if v_c.pengguna_id <> v_saya then
    perform privat.kirim_notifikasi(v_c.pengguna_id, 'bantuan_dibalas', 'Pertanyaanmu ditandai selesai',
      'CS menandai pertanyaanmu selesai. Mulai pertanyaan baru bila masih perlu bantuan.',
      '/bantuan/chat/' || v_c.id);
  end if;
end;
$$;

-- Membuka percakapan: pemilik menandai balasan CS dibaca; admin menandai pesan pengguna dibaca.
create function public.baca_pesan_bantuan(p_percakapan_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
  v_c public.percakapan_bantuan;
begin
  if v_saya is null then
    raise exception 'Masuk dulu.' using errcode = '42501';
  end if;
  select * into v_c from public.percakapan_bantuan where id = p_percakapan_id;
  if not found then
    raise exception 'Percakapan tidak ditemukan.' using errcode = 'P0002';
  end if;
  if v_c.pengguna_id = v_saya then
    update public.pesan_bantuan set dibaca_pada = now()
     where percakapan_id = v_c.id and dari_admin and dibaca_pada is null;
  else
    perform privat.wajib_admin();
    update public.pesan_bantuan set dibaca_pada = now()
     where percakapan_id = v_c.id and not dari_admin and dibaca_pada is null;
  end if;
end;
$$;

revoke execute on function privat.cek_batas_pesan_bantuan(uuid) from public, anon, authenticated;
revoke execute on function
  public.mulai_percakapan_bantuan(text, text, text, text),
  public.kirim_pesan_bantuan(uuid, text, text, text),
  public.balas_pesan_bantuan(uuid, text, text, text),
  public.selesaikan_percakapan_bantuan(uuid),
  public.baca_pesan_bantuan(uuid)
  from public, anon;
grant execute on function
  public.mulai_percakapan_bantuan(text, text, text, text),
  public.kirim_pesan_bantuan(uuid, text, text, text),
  public.balas_pesan_bantuan(uuid, text, text, text),
  public.selesaikan_percakapan_bantuan(uuid),
  public.baca_pesan_bantuan(uuid)
  to authenticated;

-- ---------------------------------------------------------------------------
-- Alamat lengkap UMKM (jalan dan nomor), terisi otomatis dari pin peta di form profil.
-- Disimpan di umkm_privat.alamat: hanya pemilik dan admin (saat verifikasi) yang membacanya.
-- Toko tetap hanya melihat kelurahan. Parameter baru berdefault null agar pemanggil lama tetap jalan;
-- null berarti alamat lama tidak diubah.
-- ---------------------------------------------------------------------------

drop function public.simpan_profil_umkm(text, public.lama_usaha, public.rentang_omzet, text, text,
  double precision, double precision);

create function public.simpan_profil_umkm(
  p_nama_usaha text,
  p_lama_usaha public.lama_usaha,
  p_rentang_omzet public.rentang_omzet,
  p_kelurahan text,
  p_kota text,
  p_lat double precision default null,
  p_lng double precision default null,
  p_alamat text default null
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_lokasi extensions.geography := privat.titik_dari(p_lat, p_lng);
  v_alamat text := nullif(trim(p_alamat), '');
begin
  if (select privat.peran_saya()) is distinct from 'umkm' then
    raise exception 'Hanya akun UMKM yang dapat mengisi profil UMKM.' using errcode = '42501';
  end if;
  if v_alamat is not null and char_length(v_alamat) not between 5 and 300 then
    raise exception 'Alamat 5 sampai 300 huruf.' using errcode = '22023';
  end if;

  insert into public.umkm (id, nama_usaha, lama_usaha, kelurahan, kota)
  values ((select auth.uid()), trim(p_nama_usaha), p_lama_usaha, trim(p_kelurahan), trim(p_kota))
  on conflict (id) do update
    set nama_usaha = excluded.nama_usaha,
        lama_usaha = coalesce(excluded.lama_usaha, public.umkm.lama_usaha),
        kelurahan = excluded.kelurahan,
        kota = excluded.kota;

  insert into public.umkm_privat as lama (umkm_id, rentang_omzet, lokasi, alamat)
  values ((select auth.uid()), p_rentang_omzet, v_lokasi, v_alamat)
  on conflict (umkm_id) do update
    set rentang_omzet = coalesce(excluded.rentang_omzet, lama.rentang_omzet),
        lokasi = coalesce(excluded.lokasi, lama.lokasi),
        alamat = coalesce(excluded.alamat, lama.alamat);
end;
$$;

revoke execute on function public.simpan_profil_umkm(text, public.lama_usaha, public.rentang_omzet, text, text,
  double precision, double precision, text) from public, anon;
grant execute on function public.simpan_profil_umkm(text, public.lama_usaha, public.rentang_omzet, text, text,
  double precision, double precision, text) to authenticated;
