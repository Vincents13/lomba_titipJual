-- Pembayaran nota: toko menandai sudah bayar, UMKM menanggapi Uang sudah diterima atau
-- Belum diterima.
--
-- Keputusan pemilik (PRD, "Konfirmasi dan lunasi"):
--   * Status lunas ditentukan penerima uang (UMKM). Toko menandai bayar (transfer atau tunai,
--     bukti opsional) → dibayar menurut toko. UMKM menekan Uang sudah diterima → lunas, atau
--     Belum diterima → pembayaran bermasalah yang dibahas lewat chat.
--   * UMKM boleh langsung menekan Uang sudah diterima dari belum dibayar (termasuk terlambat)
--     atau bermasalah; tanggal bayarnya tanggal UMKM menandai.
--   * Nota lunas bersifat final.
--   * 11 Des: pembayaran selalu penuh (jumlah = total tagihan); alasan Belum diterima opsional.
--
-- Pola sama dengan konfirmasi: fungsi inti di skema privat (pelaku boleh kosong, via_tautan)
-- agar tautan WA toko mandiri dapat memakainya, dan pembungkus public untuk pengguna berakun.
-- Setiap inti mengunci baris nota FOR UPDATE sebelum memeriksa status, sehingga aman bila
-- privat.job_lunas_otomatis (yang juga mengunci nota) berjalan bersamaan.
-- Status kemitraan tidak diperiksa: utang tetap harus dibayar walau kemitraan sudah berakhir.

-- ---------------------------------------------------------------------------
-- Pembantu
-- ---------------------------------------------------------------------------

-- Mengunci nota dan menolak nota yang belum dikonfirmasi atau sudah lunas.
create function privat.nota_untuk_pembayaran(p_nota_id uuid)
returns public.nota
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.nota;
begin
  select * into v from public.nota where id = p_nota_id for update;
  if not found then
    raise exception 'Nota tidak ditemukan.' using errcode = '42501';
  end if;
  if v.status = 'lunas' then
    raise exception 'Nota ini sudah lunas.' using errcode = 'P0001';
  end if;
  if v.status in ('menunggu_konfirmasi', 'disanggah') then
    raise exception 'Nota ini belum dikonfirmasi toko.' using errcode = 'P0001';
  end if;
  return v;
end;
$$;

-- Memastikan pemanggil adalah UMKM pada kemitraan nota. Pihak lain tidak diberi tahu nota itu ada.
create function privat.pastikan_umkm_nota(p_nota_id uuid, p_tindakan text)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
  v_umkm uuid;
  v_toko uuid;
begin
  select k.umkm_id, k.toko_id into v_umkm, v_toko
    from public.nota n join public.kemitraan k on k.id = n.kemitraan_id
   where n.id = p_nota_id;
  if v_saya is null or not found or (v_saya is distinct from v_umkm and v_saya is distinct from v_toko) then
    raise exception 'Nota tidak ditemukan.' using errcode = '42501';
  end if;
  if v_saya is distinct from v_umkm then
    raise exception 'Hanya UMKM pada nota ini yang dapat %.', p_tindakan using errcode = '42501';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Inti: toko menandai sudah bayar (dipakai toko berakun dan, nanti, tautan WA)
-- ---------------------------------------------------------------------------

create function privat.tandai_sudah_bayar_inti(
  p_nota_id uuid,
  p_metode public.metode_bayar,
  p_bukti_path text,
  p_catatan text,
  p_pelaku uuid,
  p_via_tautan boolean
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.nota := privat.nota_untuk_pembayaran(p_nota_id);
  v_bukti text := nullif(trim(p_bukti_path), '');
  v_catatan text := nullif(trim(p_catatan), '');
  v_pembayaran_id uuid;
  v_nama record;
begin
  if v.status = 'dibayar_menurut_toko' then
    raise exception 'Toko sudah menandai bayar. Tunggu tanggapan UMKM.' using errcode = 'P0001';
  end if;
  -- Sisa status: belum_dibayar (termasuk yang tampil terlambat) atau bermasalah.
  if p_metode is null then
    raise exception 'Pilih cara bayar: tunai atau transfer.' using errcode = '22023';
  end if;

  -- Bukti opsional untuk transfer maupun tunai. Bila diisi, harus berkas yang sudah diunggah
  -- ke folder nota ini di bucket bukti-bayar.
  if v_bukti is not null then
    if left(v_bukti, 37) <> v.id::text || '/' or char_length(v_bukti) = 37 then
      raise exception 'Bukti bayar bukan untuk nota ini.' using errcode = '22023';
    end if;
    if not exists (
      select 1 from storage.objects o where o.bucket_id = 'bukti-bayar' and o.name = v_bukti
    ) then
      raise exception 'Bukti bayar tidak ditemukan. Unggah ulang buktinya.' using errcode = '22023';
    end if;
  end if;

  if v_catatan is not null and char_length(v_catatan) > 500 then
    raise exception 'Catatan paling panjang 500 huruf.' using errcode = '22023';
  end if;

  -- Pembayaran selalu penuh (keputusan 11 Des).
  insert into public.pembayaran (nota_id, metode, jumlah, bukti_path, ditandai_oleh, via_tautan, catatan)
  values (v.id, p_metode, v.total_tagihan, v_bukti, p_pelaku, coalesce(p_via_tautan, false), v_catatan)
  returning id into v_pembayaran_id;

  update public.nota set status = 'dibayar_menurut_toko' where id = v.id;

  insert into public.nota_peristiwa (nota_id, jenis, versi, pelaku_id, via_tautan)
  values (v.id, 'ditandai_bayar', v.versi_berlaku, p_pelaku, coalesce(p_via_tautan, false));

  select * into v_nama from privat.nama_pihak_nota(v.kemitraan_id);
  perform privat.kirim_notifikasi(
    (select k.umkm_id from public.kemitraan k where k.id = v.kemitraan_id),
    'pembayaran_ditandai', 'Nota ' || v.nomor || ' ditandai sudah dibayar',
    v_nama.p_nama_toko || ' menandai sudah bayar ' || privat.rupiah(v.total_tagihan) || ' lewat ' ||
      p_metode::text || '. Periksa uangnya, lalu pilih Uang sudah diterima atau Belum diterima.',
    '/umkm/nota/' || v.id);

  return v_pembayaran_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Inti: UMKM menyatakan uang sudah diterima
-- ---------------------------------------------------------------------------

create function privat.uang_sudah_diterima_inti(
  p_nota_id uuid,
  p_metode public.metode_bayar,
  p_pelaku uuid,
  p_via_tautan boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.nota := privat.nota_untuk_pembayaran(p_nota_id);
  v_pembayaran_id uuid;
  v_nama record;
begin
  if v.status = 'dibayar_menurut_toko' then
    -- Menanggapi tanda bayar toko: tanggal setor tetap tanggal toko menandai. p_metode diabaikan.
    select p.id into v_pembayaran_id
      from public.pembayaran p
     where p.nota_id = v.id and p.status = 'menunggu'
     order by p.ditandai_pada desc
     limit 1
       for update;
    if not found then
      raise exception 'Tanda bayar dari toko tidak ditemukan. Muat ulang halaman.' using errcode = 'P0001';
    end if;
    update public.pembayaran set status = 'diterima', ditanggapi_pada = now() where id = v_pembayaran_id;
  else
    -- belum_dibayar (termasuk terlambat) atau bermasalah: UMKM menerima langsung, misalnya tunai
    -- saat kunjungan. Tanggal bayar = saat UMKM menandai. Pembayaran lama yang ditolak tetap.
    if p_metode is null then
      raise exception 'Pilih cara bayar: tunai atau transfer.' using errcode = '22023';
    end if;
    insert into public.pembayaran (
      nota_id, metode, jumlah, ditandai_oleh, via_tautan, ditandai_pada, status, ditanggapi_pada
    )
    values (v.id, p_metode, v.total_tagihan, p_pelaku, coalesce(p_via_tautan, false), now(), 'diterima', now());
  end if;

  update public.nota set status = 'lunas', lunas_pada = now() where id = v.id;

  insert into public.nota_peristiwa (nota_id, jenis, versi, pelaku_id, via_tautan)
  values (v.id, 'uang_diterima', v.versi_berlaku, p_pelaku, coalesce(p_via_tautan, false));

  -- Tautan WA berlaku sampai nota lunas.
  update public.nota_tautan set dicabut_pada = now() where nota_id = v.id and dicabut_pada is null;

  -- Toko mandiri tidak punya akun (toko_id kosong), sehingga dilewati kirim_notifikasi.
  select * into v_nama from privat.nama_pihak_nota(v.kemitraan_id);
  perform privat.kirim_notifikasi(
    (select k.toko_id from public.kemitraan k where k.id = v.kemitraan_id),
    'nota_lunas', 'Nota ' || v.nomor || ' lunas',
    v_nama.p_nama_umkm || ' sudah menerima pembayaran ' || privat.rupiah(v.total_tagihan) || '.',
    '/toko/nota/' || v.id);
end;
$$;

-- ---------------------------------------------------------------------------
-- Inti: UMKM menyatakan uang belum diterima
-- ---------------------------------------------------------------------------

create function privat.belum_diterima_inti(
  p_nota_id uuid,
  p_alasan text,
  p_pelaku uuid,
  p_via_tautan boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.nota := privat.nota_untuk_pembayaran(p_nota_id);
  v_alasan text := nullif(trim(p_alasan), '');
  v_pembayaran_id uuid;
  v_nama record;
begin
  if v.status <> 'dibayar_menurut_toko' then
    raise exception 'Toko belum menandai sudah bayar untuk nota ini.' using errcode = 'P0001';
  end if;
  -- Alasan opsional (keputusan 11 Des).
  if v_alasan is not null and char_length(v_alasan) > 500 then
    raise exception 'Alasan paling panjang 500 huruf.' using errcode = '22023';
  end if;

  select p.id into v_pembayaran_id
    from public.pembayaran p
   where p.nota_id = v.id and p.status = 'menunggu'
   order by p.ditandai_pada desc
   limit 1
     for update;
  if not found then
    raise exception 'Tanda bayar dari toko tidak ditemukan. Muat ulang halaman.' using errcode = 'P0001';
  end if;
  update public.pembayaran set status = 'ditolak', ditanggapi_pada = now() where id = v_pembayaran_id;

  update public.nota set status = 'bermasalah' where id = v.id;

  insert into public.nota_peristiwa (nota_id, jenis, versi, pelaku_id, via_tautan, alasan)
  values (v.id, 'belum_diterima', v.versi_berlaku, p_pelaku, coalesce(p_via_tautan, false), v_alasan);

  select * into v_nama from privat.nama_pihak_nota(v.kemitraan_id);
  perform privat.kirim_notifikasi(
    (select k.toko_id from public.kemitraan k where k.id = v.kemitraan_id),
    'pembayaran_belum_diterima', 'Pembayaran nota ' || v.nomor || ' belum diterima',
    left(v_nama.p_nama_umkm || ' belum menerima pembayaran ' || privat.rupiah(v.total_tagihan) || '.' ||
           coalesce(' Alasan: ' || rtrim(v_alasan, '.') || '.', '') ||
           ' Bahas lewat chat, lalu tandai bayar lagi bila sudah dibayar.',
         500),
    '/toko/nota/' || v.id);
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC pengguna berakun
-- ---------------------------------------------------------------------------

create function public.tandai_sudah_bayar(
  p_nota_id uuid,
  p_metode public.metode_bayar,
  p_bukti_path text default null,
  p_catatan text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform privat.pastikan_toko_nota(p_nota_id, 'menandai sudah bayar');
  return privat.tandai_sudah_bayar_inti(p_nota_id, p_metode, p_bukti_path, p_catatan, (select auth.uid()), false);
end;
$$;

create function public.uang_sudah_diterima(p_nota_id uuid, p_metode public.metode_bayar default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform privat.pastikan_umkm_nota(p_nota_id, 'menyatakan uang sudah diterima');
  perform privat.uang_sudah_diterima_inti(p_nota_id, p_metode, (select auth.uid()), false);
end;
$$;

create function public.belum_diterima(p_nota_id uuid, p_alasan text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform privat.pastikan_umkm_nota(p_nota_id, 'menyatakan uang belum diterima');
  perform privat.belum_diterima_inti(p_nota_id, p_alasan, (select auth.uid()), false);
end;
$$;

-- ---------------------------------------------------------------------------
-- Hak menjalankan
-- ---------------------------------------------------------------------------

revoke execute on function
  privat.nota_untuk_pembayaran(uuid),
  privat.pastikan_umkm_nota(uuid, text),
  privat.tandai_sudah_bayar_inti(uuid, public.metode_bayar, text, text, uuid, boolean),
  privat.uang_sudah_diterima_inti(uuid, public.metode_bayar, uuid, boolean),
  privat.belum_diterima_inti(uuid, text, uuid, boolean)
  from public, anon, authenticated;

revoke execute on function
  public.tandai_sudah_bayar(uuid, public.metode_bayar, text, text),
  public.uang_sudah_diterima(uuid, public.metode_bayar),
  public.belum_diterima(uuid, text)
  from public, anon;
grant execute on function
  public.tandai_sudah_bayar(uuid, public.metode_bayar, text, text),
  public.uang_sudah_diterima(uuid, public.metode_bayar),
  public.belum_diterima(uuid, text)
  to authenticated;
