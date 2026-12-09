-- Kemitraan dan kontrak berversi: ajukan, usul perubahan, setujui, tolak, batalkan, akhiri.
--
-- Tabel kemitraan dan kontrak tidak memberi hak tulis kepada pengguna. Semua penulisan
-- lewat fungsi SECURITY DEFINER di bawah ini, dan setiap fungsi memeriksa sendiri siapa
-- pemanggilnya. Keputusan pemilik (PRD, 8 Des 2026):
--   * UMKM maupun toko boleh mengusulkan versi baru. Pengusul otomatis setuju; pihak lain
--     menyetujui atau menolak. Usulan yang lebih baru menggantikan usulan yang masih menunggu.
--     Selama usulan menunggu, versi lama tetap berlaku.
--   * Kemitraan hanya boleh diakhiri bila sisa di rak 0 dan semua nota lunas.
--   * Toko yang mematikan saklar "menerima titipan" tidak bisa diajukan. Kategori produk
--     yang tidak cocok tetap boleh diajukan (peringatan ditampilkan di aplikasi).
--
-- Status kemitraan tetap memakai enum lama. Pengajuan yang dibatalkan UMKM, atau usulan
-- balasan toko yang ditolak UMKM sebelum pernah aktif, menjadi 'berakhir'. Aplikasi
-- menampilkannya sebagai "Dibatalkan" karena tidak pernah punya versi yang berlaku.

alter table public.kontrak
  add column ditolak_pada timestamptz,
  add column ditolak_oleh uuid references public.profiles (id),
  add column alasan_tolak text check (char_length(alasan_tolak) <= 500),
  add constraint kontrak_ditolak_tidak_berlaku check (ditolak_pada is null or berlaku_sejak is null);

alter table public.kemitraan
  add column diakhiri_pada timestamptz,
  add column diakhiri_oleh uuid references public.profiles (id);

-- Aturan retur bawaan bila UMKM tidak menulis sendiri dan toko belum mengisi aturan retur.
insert into public.pengaturan (kunci, nilai, keterangan) values
  ('aturan_retur_bawaan',
   '"Barang rusak atau kedaluwarsa dikembalikan ke UMKM dan tidak ditagih."',
   'Aturan retur yang diisi otomatis pada pengajuan bila toko belum menulis aturan retur.');

-- ---------------------------------------------------------------------------
-- Baca: status tiap versi dan versi yang berlaku
-- ---------------------------------------------------------------------------

-- disetujui  = pernah berlaku (versi berlaku saat ini adalah yang tertinggi di antaranya)
-- ditolak    = ditolak pihak lain
-- digantikan = masih menunggu tetapi sudah ada versi yang lebih baru
-- menunggu   = usulan terbaru yang belum disetujui pihak lain
create view public.kontrak_dengan_status
with (security_invoker = true) as
select
  k.id, k.kemitraan_id, k.versi, k.jenis_jatuh_tempo, k.jatuh_tempo_hari, k.jatuh_tempo_tanggal,
  k.aturan_retur, k.catatan, k.diusulkan_oleh, k.disetujui_umkm_pada, k.disetujui_toko_pada,
  k.berlaku_sejak, k.ditolak_pada, k.ditolak_oleh, k.alasan_tolak, k.dibuat_pada,
  case
    when k.berlaku_sejak is not null then 'disetujui'
    when k.ditolak_pada is not null then 'ditolak'
    when exists (
      select 1 from public.kontrak b where b.kemitraan_id = k.kemitraan_id and b.versi > k.versi
    ) then 'digantikan'
    else 'menunggu'
  end as status_versi
from public.kontrak k;

-- Hak bawaan skema public memberi semua hak ke anon; batasi ke baca oleh pengguna masuk.
revoke all on public.kontrak_dengan_status from anon, authenticated;
grant select on public.kontrak_dengan_status to authenticated;
grant select on public.kontrak_dengan_status to service_role;

-- Versi kontrak yang berlaku pada waktu tertentu. Dipakai surat titip untuk mengunci harga.
-- Mengembalikan 0 atau 1 baris; RLS kontrak memastikan hanya para pihak yang bisa membaca.
create function public.kontrak_berlaku(p_kemitraan_id uuid, p_pada timestamptz default now())
returns setof public.kontrak
language sql
stable
security invoker
set search_path = ''
rows 1
as $$
  select k.*
    from public.kontrak k
   where k.kemitraan_id = p_kemitraan_id
     and k.berlaku_sejak is not null
     and k.berlaku_sejak <= p_pada
   order by k.versi desc
   limit 1;
$$;

-- Mitra tetap bisa membaca nama produk di kontrak walau produk itu kemudian dinonaktifkan.
create policy "produk dalam kontrak dibaca mitra" on public.produk
  for select to authenticated
  using (exists (
    select 1
      from public.kontrak_item ki
      join public.kontrak k on k.id = ki.kontrak_id
     where ki.produk_id = produk.id
       and privat.adalah_pihak_kemitraan(k.kemitraan_id)
  ));

-- ---------------------------------------------------------------------------
-- Pembantu (hanya dipanggil fungsi lain, tidak bisa dipanggil pengguna)
-- ---------------------------------------------------------------------------

create function privat.kirim_notifikasi(
  p_penerima uuid, p_jenis text, p_judul text, p_isi text, p_tautan text
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.notifikasi (penerima_id, jenis, judul, isi, tautan)
  select p_penerima, p_jenis, p_judul, p_isi, p_tautan
   where p_penerima is not null;
$$;

-- Jalur halaman kemitraan untuk masing-masing pihak.
create function privat.tautan_kemitraan(p_kemitraan public.kemitraan, p_untuk uuid)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when p_untuk = p_kemitraan.umkm_id
              then '/umkm/kemitraan/' || p_kemitraan.id
              else '/toko/pengajuan/' || p_kemitraan.id end;
$$;

-- Mengunci baris kemitraan dan memastikan pemanggil adalah salah satu pihaknya.
create function privat.kemitraan_untuk_diubah(p_kemitraan_id uuid)
returns public.kemitraan
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
  v public.kemitraan;
begin
  select * into v from public.kemitraan where id = p_kemitraan_id for update;
  if not found or v_saya is null
     or (v.umkm_id is distinct from v_saya and v.toko_id is distinct from v_saya) then
    raise exception 'Kemitraan tidak ditemukan.' using errcode = '42501';
  end if;
  return v;
end;
$$;

-- Memeriksa isian lalu menulis satu versi kontrak beserta harga per produk.
-- Pengusul otomatis dianggap setuju. Untuk toko mandiri versi langsung berlaku.
create function privat.tulis_versi_kontrak(
  p_kemitraan public.kemitraan,
  p_pengusul uuid,
  p_item jsonb,
  p_jenis public.jenis_jatuh_tempo,
  p_hari integer,
  p_tanggal integer,
  p_aturan_retur text,
  p_catatan text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_versi integer;
  v_id uuid;
  v_jumlah integer;
  v_cocok integer;
  v_unik integer;
  v_pengusul_umkm boolean := p_pengusul = p_kemitraan.umkm_id;
  v_langsung boolean := p_kemitraan.toko_mandiri_id is not null;
  v_aturan text := nullif(trim(p_aturan_retur), '');
begin
  if p_item is null or jsonb_typeof(p_item) <> 'array' or jsonb_array_length(p_item) = 0 then
    raise exception 'Pilih minimal satu produk untuk dititipkan.' using errcode = '22023';
  end if;
  v_jumlah := jsonb_array_length(p_item);
  if v_jumlah > 30 then
    raise exception 'Satu kontrak paling banyak berisi 30 produk.' using errcode = '22023';
  end if;

  if exists (
    select 1 from jsonb_to_recordset(p_item) as x(produk_id uuid, harga_jual integer, harga_setor integer)
     where x.produk_id is null or x.harga_jual is null or x.harga_setor is null
        or x.harga_jual <= 0 or x.harga_setor <= 0
  ) then
    raise exception 'Isi harga jual dan harga setor setiap produk dengan angka lebih dari 0.'
      using errcode = '22023';
  end if;

  if exists (
    select 1 from jsonb_to_recordset(p_item) as x(produk_id uuid, harga_jual integer, harga_setor integer)
     where x.harga_setor > x.harga_jual
  ) then
    raise exception 'Harga setor tidak boleh lebih besar dari harga jual.' using errcode = '22023';
  end if;

  select count(distinct x.produk_id), count(p.id)
    into v_unik, v_cocok
    from jsonb_to_recordset(p_item) as x(produk_id uuid)
    left join public.produk p
      on p.id = x.produk_id and p.umkm_id = p_kemitraan.umkm_id and p.aktif;
  if v_unik <> v_jumlah then
    raise exception 'Ada produk yang tercantum lebih dari sekali.' using errcode = '22023';
  end if;
  if v_cocok <> v_jumlah then
    raise exception 'Ada produk yang tidak aktif atau bukan milik UMKM ini.' using errcode = '22023';
  end if;

  if v_aturan is null then
    raise exception 'Tulis aturan retur.' using errcode = '22023';
  end if;
  if p_jenis = 'h_plus' and (p_hari is null or p_hari not between 1 and 90) then
    raise exception 'Jatuh tempo H+X harus antara 1 dan 90 hari.' using errcode = '22023';
  end if;
  if p_jenis = 'tanggal_tetap' and (p_tanggal is null or p_tanggal not between 1 and 28) then
    raise exception 'Tanggal jatuh tempo harus antara 1 dan 28.' using errcode = '22023';
  end if;

  select coalesce(max(k.versi), 0) + 1 into v_versi
    from public.kontrak k where k.kemitraan_id = p_kemitraan.id;

  insert into public.kontrak (
    kemitraan_id, versi, jenis_jatuh_tempo, jatuh_tempo_hari, jatuh_tempo_tanggal,
    aturan_retur, catatan, diusulkan_oleh, disetujui_umkm_pada, disetujui_toko_pada, berlaku_sejak
  )
  values (
    p_kemitraan.id, v_versi, p_jenis,
    case when p_jenis = 'h_plus' then p_hari end,
    case when p_jenis = 'tanggal_tetap' then p_tanggal end,
    v_aturan, nullif(trim(p_catatan), ''), p_pengusul,
    case when v_pengusul_umkm then now() end,
    case when not v_pengusul_umkm then now() end,
    case when v_langsung then now() end
  )
  returning id into v_id;

  insert into public.kontrak_item (kontrak_id, produk_id, harga_jual, harga_setor)
  select v_id, x.produk_id, x.harga_jual, x.harga_setor
    from jsonb_to_recordset(p_item) as x(produk_id uuid, harga_jual integer, harga_setor integer);

  return v_id;
end;
$$;

-- Versi yang boleh disetujui atau ditolak: usulan terbaru yang masih menunggu.
create function privat.versi_menunggu(p_kontrak_id uuid, p_kemitraan public.kemitraan)
returns public.kontrak
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.kontrak;
begin
  select * into v from public.kontrak where id = p_kontrak_id for update;
  if p_kemitraan.status not in ('diajukan', 'aktif') then
    raise exception 'Kemitraan ini sudah tidak berjalan.' using errcode = 'P0001';
  end if;
  if v.berlaku_sejak is not null then
    raise exception 'Versi ini sudah disetujui.' using errcode = 'P0001';
  end if;
  if v.ditolak_pada is not null then
    raise exception 'Versi ini sudah ditolak.' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from public.kontrak b where b.kemitraan_id = v.kemitraan_id and b.versi > v.versi
  ) then
    raise exception 'Sudah ada usulan yang lebih baru. Muat ulang halaman.' using errcode = 'P0001';
  end if;
  return v;
end;
$$;

revoke execute on function
  privat.kirim_notifikasi(uuid, text, text, text, text),
  privat.tautan_kemitraan(public.kemitraan, uuid),
  privat.kemitraan_untuk_diubah(uuid),
  privat.tulis_versi_kontrak(public.kemitraan, uuid, jsonb, public.jenis_jatuh_tempo, integer, integer, text, text),
  privat.versi_menunggu(uuid, public.kemitraan)
  from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- UMKM: ajukan titip ke toko terdaftar (kontrak versi 1)
-- ---------------------------------------------------------------------------

create function public.ajukan_kemitraan(
  p_toko_id uuid,
  p_item jsonb,
  p_jenis_jatuh_tempo public.jenis_jatuh_tempo,
  p_jatuh_tempo_hari integer default null,
  p_jatuh_tempo_tanggal integer default null,
  p_aturan_retur text default null,
  p_catatan text default null,
  p_pesan text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
  v_umkm public.umkm;
  v_toko public.toko;
  v_kemitraan public.kemitraan;
  v_aturan text;
begin
  if v_saya is null or (select privat.peran_saya()) is distinct from 'umkm' then
    raise exception 'Hanya akun UMKM yang dapat mengajukan titip.' using errcode = '42501';
  end if;
  select * into v_umkm from public.umkm where id = v_saya;
  if not found then
    raise exception 'Lengkapi profil UMKM dulu.' using errcode = '42501';
  end if;

  select * into v_toko from public.toko where id = p_toko_id;
  if not found then
    raise exception 'Toko tidak ditemukan.' using errcode = '22023';
  end if;
  if not v_toko.menerima_titipan then
    raise exception 'Toko ini sedang tidak menerima titipan.' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from public.kemitraan k
     where k.umkm_id = v_saya and k.toko_id = p_toko_id and k.status in ('diajukan', 'aktif')
  ) then
    raise exception 'Kamu sudah punya pengajuan atau kemitraan yang berjalan dengan toko ini.'
      using errcode = '23505';
  end if;

  v_aturan := coalesce(
    nullif(trim(p_aturan_retur), ''),
    nullif(trim(v_toko.aturan_retur), ''),
    (select p.nilai #>> '{}' from public.pengaturan p where p.kunci = 'aturan_retur_bawaan')
  );

  insert into public.kemitraan (umkm_id, toko_id)
  values (v_saya, p_toko_id)
  returning * into v_kemitraan;

  perform privat.tulis_versi_kontrak(
    v_kemitraan, v_saya, p_item, p_jenis_jatuh_tempo, p_jatuh_tempo_hari,
    p_jatuh_tempo_tanggal, v_aturan, p_catatan
  );

  if nullif(trim(p_pesan), '') is not null then
    insert into public.pesan (kemitraan_id, pengirim_id, isi)
    values (v_kemitraan.id, v_saya, left(trim(p_pesan), 2000));
  end if;

  perform privat.kirim_notifikasi(
    p_toko_id, 'pengajuan_baru', 'Pengajuan titip baru',
    v_umkm.nama_usaha || ' ingin menitipkan produk di ' || v_toko.nama || '.',
    privat.tautan_kemitraan(v_kemitraan, p_toko_id)
  );

  return v_kemitraan.id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Kedua pihak: usulkan versi baru (perubahan harga, produk, jatuh tempo, aturan retur)
-- ---------------------------------------------------------------------------

create function public.usulkan_perubahan_kontrak(
  p_kemitraan_id uuid,
  p_item jsonb,
  p_jenis_jatuh_tempo public.jenis_jatuh_tempo,
  p_jatuh_tempo_hari integer default null,
  p_jatuh_tempo_tanggal integer default null,
  p_aturan_retur text default null,
  p_catatan text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
  v_m public.kemitraan := privat.kemitraan_untuk_diubah(p_kemitraan_id);
  v_id uuid;
  v_lawan uuid;
begin
  if v_m.status not in ('diajukan', 'aktif') then
    raise exception 'Kemitraan ini sudah tidak berjalan.' using errcode = 'P0001';
  end if;

  v_id := privat.tulis_versi_kontrak(
    v_m, v_saya, p_item, p_jenis_jatuh_tempo, p_jatuh_tempo_hari,
    p_jatuh_tempo_tanggal, p_aturan_retur, p_catatan
  );

  v_lawan := case when v_saya = v_m.umkm_id then v_m.toko_id else v_m.umkm_id end;
  perform privat.kirim_notifikasi(
    v_lawan, 'usulan_kontrak', 'Ada usulan perubahan kontrak',
    'Buka usulan untuk menyetujui atau menolaknya.',
    privat.tautan_kemitraan(v_m, v_lawan)
  );

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Pihak lain: setujui usulan terbaru. Kontrak berlaku dan kemitraan menjadi aktif.
-- ---------------------------------------------------------------------------

create function public.setujui_kontrak(p_kontrak_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
  v_kemitraan_id uuid;
  v_m public.kemitraan;
  v_k public.kontrak;
  v_saya_umkm boolean;
begin
  select k.kemitraan_id into v_kemitraan_id from public.kontrak k where k.id = p_kontrak_id;
  if v_kemitraan_id is null then
    raise exception 'Kontrak tidak ditemukan.' using errcode = '42501';
  end if;
  v_m := privat.kemitraan_untuk_diubah(v_kemitraan_id);
  v_k := privat.versi_menunggu(p_kontrak_id, v_m);

  v_saya_umkm := v_saya = v_m.umkm_id;
  if (v_saya_umkm and v_k.disetujui_umkm_pada is not null)
     or (not v_saya_umkm and v_k.disetujui_toko_pada is not null) then
    raise exception 'Kamu sudah menyetujui versi ini. Menunggu pihak lain.' using errcode = 'P0001';
  end if;

  update public.kontrak
     set disetujui_umkm_pada = coalesce(disetujui_umkm_pada, now()),
         disetujui_toko_pada = coalesce(disetujui_toko_pada, now()),
         berlaku_sejak = now()
   where id = p_kontrak_id;

  update public.kemitraan set status = 'aktif' where id = v_m.id and status = 'diajukan';

  perform privat.kirim_notifikasi(
    v_k.diusulkan_oleh, 'kontrak_disetujui', 'Kontrak versi ' || v_k.versi || ' disetujui',
    'Kontrak sudah berlaku. Pengantaran berikutnya memakai harga versi ini.',
    privat.tautan_kemitraan(v_m, v_k.diusulkan_oleh)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Pihak lain: tolak usulan terbaru.
-- Saat masih diajukan: penolakan toko membuat kemitraan ditolak; penolakan UMKM atas
-- usulan balasan toko membuat pengajuan berakhir (dibatalkan).
-- Saat aktif: hanya versi itu yang ditolak, versi lama tetap berlaku.
-- ---------------------------------------------------------------------------

create function public.tolak_kontrak(p_kontrak_id uuid, p_alasan text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
  v_kemitraan_id uuid;
  v_m public.kemitraan;
  v_k public.kontrak;
  v_saya_umkm boolean;
begin
  select k.kemitraan_id into v_kemitraan_id from public.kontrak k where k.id = p_kontrak_id;
  if v_kemitraan_id is null then
    raise exception 'Kontrak tidak ditemukan.' using errcode = '42501';
  end if;
  v_m := privat.kemitraan_untuk_diubah(v_kemitraan_id);
  v_k := privat.versi_menunggu(p_kontrak_id, v_m);

  v_saya_umkm := v_saya = v_m.umkm_id;
  if v_k.diusulkan_oleh = v_saya then
    raise exception 'Usulanmu sendiri tidak bisa ditolak. Kirim usulan baru atau batalkan pengajuan.'
      using errcode = 'P0001';
  end if;

  update public.kontrak
     set ditolak_pada = now(),
         ditolak_oleh = v_saya,
         alasan_tolak = nullif(left(trim(p_alasan), 500), '')
   where id = p_kontrak_id;

  if v_m.status = 'diajukan' then
    if v_saya_umkm then
      update public.kemitraan
         set status = 'berakhir', diakhiri_pada = now(), diakhiri_oleh = v_saya
       where id = v_m.id;
    else
      update public.kemitraan set status = 'ditolak' where id = v_m.id;
    end if;
  end if;

  perform privat.kirim_notifikasi(
    v_k.diusulkan_oleh, 'kontrak_ditolak',
    case when v_m.status = 'diajukan' and not v_saya_umkm then 'Pengajuan titip ditolak'
         else 'Usulan kontrak ditolak' end,
    nullif(left(trim(p_alasan), 500), ''),
    privat.tautan_kemitraan(v_m, v_k.diusulkan_oleh)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- UMKM: batalkan pengajuan yang belum pernah aktif
-- ---------------------------------------------------------------------------

create function public.batalkan_pengajuan(p_kemitraan_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
  v_m public.kemitraan := privat.kemitraan_untuk_diubah(p_kemitraan_id);
begin
  if v_saya is distinct from v_m.umkm_id then
    raise exception 'Hanya UMKM pengaju yang dapat membatalkan pengajuan.' using errcode = '42501';
  end if;
  if v_m.status <> 'diajukan' then
    raise exception 'Hanya pengajuan yang belum disetujui yang bisa dibatalkan.' using errcode = 'P0001';
  end if;

  update public.kemitraan
     set status = 'berakhir', diakhiri_pada = now(), diakhiri_oleh = v_saya
   where id = v_m.id;

  perform privat.kirim_notifikasi(
    v_m.toko_id, 'pengajuan_dibatalkan', 'Pengajuan titip dibatalkan', null,
    privat.tautan_kemitraan(v_m, v_m.toko_id)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Kedua pihak: akhiri kemitraan aktif. Syarat: sisa di rak 0 dan semua nota lunas.
-- ---------------------------------------------------------------------------

create function public.akhiri_kemitraan(p_kemitraan_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
  v_m public.kemitraan := privat.kemitraan_untuk_diubah(p_kemitraan_id);
  v_sisa bigint;
  v_nota bigint;
  v_lawan uuid;
begin
  if v_m.status <> 'aktif' then
    raise exception 'Hanya kemitraan aktif yang bisa diakhiri.' using errcode = 'P0001';
  end if;

  select coalesce(sum(i.sisa), 0) into v_sisa
    from public.surat_titip_item i
    join public.surat_titip s on s.id = i.surat_titip_id
   where s.kemitraan_id = v_m.id;
  if v_sisa > 0 then
    raise exception 'Masih ada % barang di rak. Lakukan hitung sisa dan tarik barangnya dulu.', v_sisa
      using errcode = 'P0001';
  end if;

  select count(*) into v_nota from public.nota n where n.kemitraan_id = v_m.id and n.status <> 'lunas';
  if v_nota > 0 then
    raise exception 'Masih ada % nota yang belum lunas.', v_nota using errcode = 'P0001';
  end if;

  update public.kemitraan
     set status = 'berakhir', diakhiri_pada = now(), diakhiri_oleh = v_saya
   where id = v_m.id;

  v_lawan := case when v_saya = v_m.umkm_id then v_m.toko_id else v_m.umkm_id end;
  perform privat.kirim_notifikasi(
    v_lawan, 'kemitraan_berakhir', 'Kemitraan diakhiri',
    'Riwayat pengantaran dan nota tetap tersimpan.',
    privat.tautan_kemitraan(v_m, v_lawan)
  );
end;
$$;

revoke execute on function
  public.kontrak_berlaku(uuid, timestamptz),
  public.ajukan_kemitraan(uuid, jsonb, public.jenis_jatuh_tempo, integer, integer, text, text, text),
  public.usulkan_perubahan_kontrak(uuid, jsonb, public.jenis_jatuh_tempo, integer, integer, text, text),
  public.setujui_kontrak(uuid),
  public.tolak_kontrak(uuid, text),
  public.batalkan_pengajuan(uuid),
  public.akhiri_kemitraan(uuid)
  from public, anon;

grant execute on function
  public.kontrak_berlaku(uuid, timestamptz),
  public.ajukan_kemitraan(uuid, jsonb, public.jenis_jatuh_tempo, integer, integer, text, text, text),
  public.usulkan_perubahan_kontrak(uuid, jsonb, public.jenis_jatuh_tempo, integer, integer, text, text),
  public.setujui_kontrak(uuid),
  public.tolak_kontrak(uuid, text),
  public.batalkan_pengajuan(uuid),
  public.akhiri_kemitraan(uuid)
  to authenticated;
