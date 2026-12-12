-- Ajakan titip: toko terdaftar mengajak UMKM menitipkan produk.
-- Keputusan pemilik (opsi A): ajakan hanya undangan. Kontrak versi 1 tetap diajukan UMKM lewat
-- ajukan_kemitraan, jadi aturan kontrak, harga setor, dan persetujuan tidak berubah.
--
-- Contoh: Kedai Dimas mengajak Dapur Bu Sri untuk Keripik Tempe. Bu Sri mendapat notifikasi
-- yang membuka form pengajuan dengan toko dan produk terisi. Saat Bu Sri mengirim pengajuan,
-- ajakan menjadi "diterima"; bila Bu Sri menolak, toko mendapat notifikasi.
--
-- Batas agar tidak dipakai untuk spam:
-- - satu ajakan menunggu per pasangan toko–UMKM;
-- - ajakan menunggu kedaluwarsa setelah 14 hari;
-- - setelah ditolak, toko baru boleh mengajak UMKM yang sama lagi 7 hari kemudian.

create table public.ajakan_titip (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references public.toko (id) on delete cascade,
  umkm_id uuid not null references public.umkm (id) on delete cascade,
  -- Produk yang menarik bagi toko. Boleh kosong bila produknya dihapus kemudian.
  produk_id uuid references public.produk (id) on delete set null,
  pesan text check (char_length(pesan) <= 300),
  status text not null default 'menunggu'
    check (status in ('menunggu', 'diterima', 'ditolak', 'kedaluwarsa')),
  dibuat_pada timestamptz not null default now(),
  dijawab_pada timestamptz
);

comment on table public.ajakan_titip is
  'Undangan dari toko terdaftar agar UMKM mengajukan titip. Tidak membuat kontrak.';

create unique index ajakan_titip_menunggu_unik
  on public.ajakan_titip (toko_id, umkm_id) where status = 'menunggu';
create index ajakan_titip_umkm_idx on public.ajakan_titip (umkm_id, dibuat_pada desc);

alter table public.ajakan_titip enable row level security;

-- Cabut hak bawaan Supabase (termasuk INSERT/UPDATE/DELETE/TRUNCATE untuk anon dan
-- authenticated). Hanya kedua pihak yang dapat membaca; penulisan lewat fungsi di bawah.
revoke all on public.ajakan_titip from anon, authenticated;
grant select on public.ajakan_titip to authenticated;

create policy "ajakan dibaca kedua pihak" on public.ajakan_titip
  for select to authenticated
  using (toko_id = (select auth.uid()) or umkm_id = (select auth.uid()));

-- Ajakan menunggu yang lebih tua dari 14 hari dianggap kedaluwarsa.
create function privat.kedaluwarsakan_ajakan(p_toko_id uuid, p_umkm_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.ajakan_titip
     set status = 'kedaluwarsa', dijawab_pada = now()
   where toko_id = p_toko_id and umkm_id = p_umkm_id
     and status = 'menunggu' and dibuat_pada < now() - interval '14 days';
$$;

revoke execute on function privat.kedaluwarsakan_ajakan(uuid, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Toko: kirim ajakan
-- ---------------------------------------------------------------------------

create function public.ajak_titip(
  p_umkm_id uuid,
  p_produk_id uuid default null,
  p_pesan text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
  v_toko public.toko;
  v_umkm public.umkm;
  v_produk public.produk;
  v_ditolak timestamptz;
  v_id uuid;
  v_pesan text := nullif(trim(p_pesan), '');
begin
  if v_saya is null or (select privat.peran_saya()) is distinct from 'toko' then
    raise exception 'Hanya akun toko yang dapat mengajak titip.' using errcode = '42501';
  end if;
  select * into v_toko from public.toko where id = v_saya;
  if not found then
    raise exception 'Lengkapi profil toko dulu.' using errcode = '42501';
  end if;
  if not v_toko.menerima_titipan then
    raise exception 'Nyalakan saklar menerima titipan di profil toko sebelum mengajak UMKM.'
      using errcode = 'P0001';
  end if;

  select * into v_umkm from public.umkm where id = p_umkm_id;
  if not found then
    raise exception 'UMKM tidak ditemukan.' using errcode = '22023';
  end if;

  if p_produk_id is not null then
    select * into v_produk from public.produk
     where id = p_produk_id and umkm_id = p_umkm_id and aktif;
    if not found then
      raise exception 'Produk tidak ditemukan atau sudah tidak aktif.' using errcode = '22023';
    end if;
  end if;

  if v_pesan is not null and char_length(v_pesan) > 300 then
    raise exception 'Pesan ajakan maksimal 300 karakter.' using errcode = '22023';
  end if;

  if exists (
    select 1 from public.kemitraan k
     where k.umkm_id = p_umkm_id and k.toko_id = v_saya and k.status in ('diajukan', 'aktif')
  ) then
    raise exception 'Tokomu sudah punya pengajuan atau kemitraan yang berjalan dengan UMKM ini.'
      using errcode = '23505';
  end if;

  perform privat.kedaluwarsakan_ajakan(v_saya, p_umkm_id);

  if exists (
    select 1 from public.ajakan_titip a
     where a.toko_id = v_saya and a.umkm_id = p_umkm_id and a.status = 'menunggu'
  ) then
    raise exception 'Ajakanmu ke UMKM ini masih menunggu jawaban.' using errcode = '23505';
  end if;

  select max(a.dijawab_pada) into v_ditolak
    from public.ajakan_titip a
   where a.toko_id = v_saya and a.umkm_id = p_umkm_id and a.status = 'ditolak';
  if v_ditolak is not null and v_ditolak > now() - interval '7 days' then
    raise exception 'UMKM ini menolak ajakanmu kurang dari 7 hari lalu. Coba lagi mulai %.',
      to_char((v_ditolak + interval '7 days') at time zone 'Asia/Jakarta', 'DD-MM-YYYY')
      using errcode = 'P0001';
  end if;

  insert into public.ajakan_titip (toko_id, umkm_id, produk_id, pesan)
  values (v_saya, p_umkm_id, p_produk_id, v_pesan)
  returning id into v_id;

  perform privat.kirim_notifikasi(
    p_umkm_id, 'ajakan_titip', 'Ajakan titip dari toko',
    left(
      v_toko.nama || ' ingin menerima titipan'
        || coalesce(' ' || v_produk.nama, ' produkmu') || '.'
        || coalesce(' "' || v_pesan || '"', ''),
      500
    ),
    '/umkm/kemitraan/ajukan?ajakan=' || v_id
  );

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- UMKM: tolak ajakan
-- ---------------------------------------------------------------------------

create function public.tolak_ajakan(p_ajakan_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
  v_ajakan public.ajakan_titip;
  v_nama_umkm text;
begin
  select * into v_ajakan from public.ajakan_titip where id = p_ajakan_id for update;
  if not found or v_ajakan.umkm_id is distinct from v_saya then
    raise exception 'Ajakan tidak ditemukan.' using errcode = '42501';
  end if;
  if v_ajakan.status <> 'menunggu' then
    raise exception 'Ajakan ini sudah dijawab.' using errcode = 'P0001';
  end if;

  update public.ajakan_titip
     set status = 'ditolak', dijawab_pada = now()
   where id = p_ajakan_id;

  select u.nama_usaha into v_nama_umkm from public.umkm u where u.id = v_saya;
  perform privat.kirim_notifikasi(
    v_ajakan.toko_id, 'ajakan_ditolak', 'Ajakan titip ditolak',
    v_nama_umkm || ' belum bisa menitipkan produk di tokomu saat ini.',
    '/toko/cari'
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Pengajuan dari UMKM ke toko yang mengajak menandai ajakan sebagai diterima
-- ---------------------------------------------------------------------------

create function privat.ajakan_diterima()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.ajakan_titip
     set status = 'diterima', dijawab_pada = now()
   where toko_id = new.toko_id and umkm_id = new.umkm_id and status = 'menunggu';
  return new;
end;
$$;

revoke execute on function privat.ajakan_diterima() from public, anon, authenticated;

create trigger kemitraan_terima_ajakan
  after insert on public.kemitraan
  for each row when (new.toko_id is not null)
  execute function privat.ajakan_diterima();

revoke execute on function public.ajak_titip(uuid, uuid, text) from public, anon;
revoke execute on function public.tolak_ajakan(uuid) from public, anon;
grant execute on function public.ajak_titip(uuid, uuid, text) to authenticated;
grant execute on function public.tolak_ajakan(uuid) to authenticated;
