-- Job harian (pg_cron), dijalankan setiap pukul 07.00 WIB:
--   1. pengingat setoran jatuh tempo besok (ke toko)
--   2. nota terlambat sehari setelah jatuh tempo (ke toko dan UMKM)
--   3. pengingat hari ke-3 dan ke-6 lalu lunas otomatis hari ke-7 setelah toko menandai bayar
--   4. produk hampir kedaluwarsa yang masih di rak (ke UMKM dan toko)
--   5. perawatan label Sedang Merintis (fungsi dari jalur Gilbert, bila sudah ada)
-- Keputusan pemilik 9 Des 2026: pengingat jatuh tempo H-1 lalu notifikasi terlambat H+1,
-- peringatan kedaluwarsa 2 hari sebelumnya ke kedua pihak. Semua notifikasi dikirim sekali.
--
-- Setiap job menerima p_hari_ini (tanggal WIB) agar tes dapat mensimulasikan tanggal.
-- Jalur nota (/umkm/nota/<id>, /toko/nota/<id>) mengikuti rencana halaman nota.

create extension if not exists pg_cron with schema pg_catalog;

insert into public.pengaturan (kunci, nilai, keterangan) values
  ('jatuh_tempo_pengingat_hari', '1', 'Pengingat setoran dikirim ke toko sekian hari sebelum jatuh tempo.'),
  ('kedaluwarsa_peringatan_hari', '2', 'Peringatan produk hampir kedaluwarsa dikirim sekian hari sebelum tanggal kedaluwarsa.')
on conflict (kunci) do nothing;

-- Catatan pengingat yang sudah dikirim, agar job yang berjalan ulang tidak mengirim dua kali.
-- kunci: id nota (jatuh_tempo, terlambat), id pembayaran (pengingat_lunas), atau id item
-- surat titip (kedaluwarsa). ke: hari ke-berapa untuk pengingat_lunas, selain itu 0.
create table privat.pengingat_terkirim (
  jenis text not null check (jenis in ('jatuh_tempo', 'terlambat', 'pengingat_lunas', 'kedaluwarsa')),
  kunci uuid not null,
  ke integer not null default 0,
  dikirim_pada timestamptz not null default now(),
  primary key (jenis, kunci, ke)
);

alter table privat.pengingat_terkirim enable row level security;
revoke all on privat.pengingat_terkirim from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Pembantu format
-- ---------------------------------------------------------------------------

create function privat.hari_ini_wib()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'Asia/Jakarta')::date;
$$;

create function privat.rupiah(p_nilai bigint)
returns text
language sql
immutable
set search_path = ''
as $$
  select 'Rp' || replace(to_char(p_nilai, 'FM999,999,999,999'), ',', '.');
$$;

create function privat.tanggal_pendek(p_tanggal date)
returns text
language sql
immutable
set search_path = ''
as $$
  select extract(day from p_tanggal)::int || ' ' ||
         (array['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'])
           [extract(month from p_tanggal)::int];
$$;

create function privat.pengaturan_angka(p_kunci text, p_bawaan integer)
returns integer
language sql
stable
set search_path = ''
as $$
  select coalesce((select (p.nilai #>> '{}')::integer from public.pengaturan p where p.kunci = p_kunci), p_bawaan);
$$;

-- Mencatat pengingat; mengembalikan true hanya bila belum pernah tercatat.
create function privat.tandai_pengingat(p_jenis text, p_kunci uuid, p_ke integer default 0)
returns boolean
language plpgsql
set search_path = ''
as $$
begin
  insert into privat.pengingat_terkirim (jenis, kunci, ke) values (p_jenis, p_kunci, p_ke)
  on conflict do nothing;
  return found;
end;
$$;

-- ---------------------------------------------------------------------------
-- 1. Pengingat setoran jatuh tempo (ke toko)
-- ---------------------------------------------------------------------------

create function privat.job_pengingat_jatuh_tempo(p_hari_ini date default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hari_ini date := coalesce(p_hari_ini, privat.hari_ini_wib());
  v_hari integer := privat.pengaturan_angka('jatuh_tempo_pengingat_hari', 1);
  v_jumlah integer := 0;
  r record;
begin
  for r in
    select n.id, n.nomor, n.total_tagihan, n.jatuh_tempo, k.toko_id, u.nama_usaha
      from public.nota n
      join public.kemitraan k on k.id = n.kemitraan_id
      join public.umkm u on u.id = k.umkm_id
     where n.status = 'belum_dibayar'
       and k.toko_id is not null
       and n.jatuh_tempo between v_hari_ini and v_hari_ini + v_hari
  loop
    continue when not privat.tandai_pengingat('jatuh_tempo', r.id);
    perform privat.kirim_notifikasi(
      r.toko_id, 'jatuh_tempo',
      'Setoran jatuh tempo ' || case r.jatuh_tempo - v_hari_ini
                                  when 0 then 'hari ini'
                                  when 1 then 'besok'
                                  else privat.tanggal_pendek(r.jatuh_tempo) end,
      'Nota ' || r.nomor || ': ' || privat.rupiah(r.total_tagihan) || ' ke ' || r.nama_usaha ||
        ', paling lambat ' || privat.tanggal_pendek(r.jatuh_tempo) || '.',
      '/toko/nota/' || r.id);
    v_jumlah := v_jumlah + 1;
  end loop;
  return v_jumlah;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. Nota terlambat (ke toko dan UMKM), sehari setelah jatuh tempo lewat
-- ---------------------------------------------------------------------------

create function privat.job_nota_terlambat(p_hari_ini date default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hari_ini date := coalesce(p_hari_ini, privat.hari_ini_wib());
  v_jumlah integer := 0;
  r record;
begin
  for r in
    select n.id, n.nomor, n.total_tagihan, n.jatuh_tempo, k.umkm_id, k.toko_id,
           u.nama_usaha, coalesce(t.nama, m.nama) as nama_toko
      from public.nota n
      join public.kemitraan k on k.id = n.kemitraan_id
      join public.umkm u on u.id = k.umkm_id
      left join public.toko t on t.id = k.toko_id
      left join public.toko_mandiri m on m.id = k.toko_mandiri_id
     where n.status = 'belum_dibayar'
       and n.jatuh_tempo < v_hari_ini
  loop
    continue when not privat.tandai_pengingat('terlambat', r.id);
    perform privat.kirim_notifikasi(
      r.toko_id, 'nota_terlambat', 'Setoran terlambat',
      'Nota ' || r.nomor || ': ' || privat.rupiah(r.total_tagihan) || ' ke ' || r.nama_usaha ||
        ' jatuh tempo ' || privat.tanggal_pendek(r.jatuh_tempo) || '. Tandai bila sudah dibayar.',
      '/toko/nota/' || r.id);
    perform privat.kirim_notifikasi(
      r.umkm_id, 'nota_terlambat', 'Setoran dari ' || r.nama_toko || ' terlambat',
      'Nota ' || r.nomor || ': ' || privat.rupiah(r.total_tagihan) || ', jatuh tempo ' ||
        privat.tanggal_pendek(r.jatuh_tempo) || '.',
      '/umkm/nota/' || r.id);
    v_jumlah := v_jumlah + 1;
  end loop;
  return v_jumlah;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. Pengingat ke UMKM lalu lunas otomatis setelah toko menandai bayar
-- Hari dihitung dari tanggal (WIB) pembayaran terakhir yang masih menunggu. Bila UMKM
-- menekan Belum diterima lalu toko menandai bayar lagi, hitungan mulai dari pembayaran baru.
-- ---------------------------------------------------------------------------

create function privat.job_lunas_otomatis(p_hari_ini date default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hari_ini date := coalesce(p_hari_ini, privat.hari_ini_wib());
  v_batas integer := privat.pengaturan_angka('lunas_otomatis_hari', 7);
  v_pengingat integer[] := coalesce(
    (select array(select jsonb_array_elements_text(p.nilai)::integer)
       from public.pengaturan p where p.kunci = 'pengingat_lunas_hari'),
    array[3, 6]);
  v_lunas integer := 0;
  v_umur integer;
  v_ke integer;
  r record;
begin
  for r in
    select n.id, n.nomor, n.versi_berlaku, k.umkm_id, k.toko_id, u.nama_usaha,
           coalesce(t.nama, m.nama) as nama_toko,
           p.id as pembayaran_id, p.jumlah, p.ditandai_pada
      from public.nota n
      join public.kemitraan k on k.id = n.kemitraan_id
      join public.umkm u on u.id = k.umkm_id
      left join public.toko t on t.id = k.toko_id
      left join public.toko_mandiri m on m.id = k.toko_mandiri_id
      join lateral (
        select * from public.pembayaran p
         where p.nota_id = n.id
         order by p.ditandai_pada desc
         limit 1
      ) p on p.status = 'menunggu'
     where n.status = 'dibayar_menurut_toko'
       for update of n
  loop
    v_umur := v_hari_ini - (r.ditandai_pada at time zone 'Asia/Jakarta')::date;

    if v_umur >= v_batas then
      update public.pembayaran
         set status = 'diterima', ditanggapi_pada = now()
       where id = r.pembayaran_id and status = 'menunggu';
      update public.nota
         set status = 'lunas', lunas_pada = now()
       where id = r.id and status = 'dibayar_menurut_toko';
      insert into public.nota_peristiwa (nota_id, jenis, versi, pelaku_id, alasan)
      values (r.id, 'lunas_otomatis', r.versi_berlaku, null,
              'UMKM tidak menanggapi ' || v_batas || ' hari setelah toko menandai bayar.');
      -- Tautan WA berlaku sampai nota lunas.
      update public.nota_tautan
         set dicabut_pada = now()
       where nota_id = r.id and dicabut_pada is null;

      perform privat.kirim_notifikasi(
        r.umkm_id, 'lunas_otomatis', 'Nota ' || r.nomor || ' lunas otomatis',
        r.nama_toko || ' menandai sudah bayar ' || privat.rupiah(r.jumlah) || ' ' || v_batas ||
          ' hari lalu dan belum ditanggapi.',
        '/umkm/nota/' || r.id);
      perform privat.kirim_notifikasi(
        r.toko_id, 'lunas_otomatis', 'Nota ' || r.nomor || ' lunas',
        'Pembayaran ' || privat.rupiah(r.jumlah) || ' ke ' || r.nama_usaha || ' dianggap diterima.',
        '/toko/nota/' || r.id);
      v_lunas := v_lunas + 1;
      continue;
    end if;

    -- Pengingat: kirim satu pengingat untuk hari terbesar yang sudah tercapai. Bila job
    -- sempat terlewat beberapa hari, pengingat yang lebih awal ditandai tanpa dikirim.
    select max(h) into v_ke from unnest(v_pengingat) h where h <= v_umur and h < v_batas;
    continue when v_ke is null;
    if privat.tandai_pengingat('pengingat_lunas', r.pembayaran_id, v_ke) then
      perform privat.tandai_pengingat('pengingat_lunas', r.pembayaran_id, h)
         from unnest(v_pengingat) h where h < v_ke;
      perform privat.kirim_notifikasi(
        r.umkm_id, 'pengingat_lunas', 'Cek pembayaran dari ' || r.nama_toko,
        r.nama_toko || ' menandai sudah bayar ' || privat.rupiah(r.jumlah) || ' untuk nota ' ||
          r.nomor || '. Nota lunas otomatis dalam ' || (v_batas - v_umur) ||
          ' hari bila tidak ditanggapi.',
        '/umkm/nota/' || r.id);
    end if;
  end loop;
  return v_lunas;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Produk hampir kedaluwarsa yang masih di rak. Satu notifikasi per pengantaran untuk
-- tiap pihak, berisi item yang baru masuk batas peringatan.
-- ---------------------------------------------------------------------------

create function privat.job_kedaluwarsa(p_hari_ini date default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hari_ini date := coalesce(p_hari_ini, privat.hari_ini_wib());
  v_hari integer := privat.pengaturan_angka('kedaluwarsa_peringatan_hari', 2);
  v_jumlah integer := 0;
  v_item uuid[];
  r record;
begin
  -- Catat dulu item yang baru masuk batas peringatan; yang sudah pernah tercatat dilewati.
  with tercatat as (
    insert into privat.pengingat_terkirim (jenis, kunci)
    select 'kedaluwarsa', i.id
      from public.surat_titip_item i
      join public.surat_titip s on s.id = i.surat_titip_id
      join public.kemitraan k on k.id = s.kemitraan_id
     where i.sisa > 0
       and k.status = 'aktif'
       and i.kedaluwarsa between v_hari_ini and v_hari_ini + v_hari
    on conflict do nothing
    returning kunci
  )
  select coalesce(array_agg(kunci), '{}') into v_item from tercatat;

  for r in
    select s.id, k.id as kemitraan_id, k.umkm_id, k.toko_id, k.toko_mandiri_id,
           coalesce(t.nama, m.nama) as nama_toko, u.nama_usaha,
           min(i.kedaluwarsa) as kedaluwarsa,
           string_agg(i.sisa || ' ' || p.nama, ', ' order by i.kedaluwarsa, p.nama) as daftar
      from public.surat_titip_item i
      join public.produk p on p.id = i.produk_id
      join public.surat_titip s on s.id = i.surat_titip_id
      join public.kemitraan k on k.id = s.kemitraan_id
      join public.umkm u on u.id = k.umkm_id
      left join public.toko t on t.id = k.toko_id
      left join public.toko_mandiri m on m.id = k.toko_mandiri_id
     where i.id = any (v_item)
     group by s.id, k.id, k.umkm_id, k.toko_id, k.toko_mandiri_id, t.nama, m.nama, u.nama_usaha
  loop
    perform privat.kirim_notifikasi(
      r.umkm_id, 'kedaluwarsa', 'Produk hampir kedaluwarsa di ' || r.nama_toko,
      r.daftar || ' kedaluwarsa ' || privat.tanggal_pendek(r.kedaluwarsa) || '.',
      case when r.toko_mandiri_id is not null then '/umkm/toko-mandiri/' || r.toko_mandiri_id
           else '/umkm/kemitraan/' || r.kemitraan_id end);
    perform privat.kirim_notifikasi(
      r.toko_id, 'kedaluwarsa', 'Titipan ' || r.nama_usaha || ' hampir kedaluwarsa',
      r.daftar || ' kedaluwarsa ' || privat.tanggal_pendek(r.kedaluwarsa) || '.',
      '/toko/pengajuan/' || r.kemitraan_id);
    v_jumlah := v_jumlah + 1;
  end loop;
  return v_jumlah;
end;
$$;

-- ---------------------------------------------------------------------------
-- Pembungkus untuk pg_cron. Tiap job berjalan di subtransaksi sendiri: bila satu gagal,
-- perubahannya dibatalkan dan dicatat, job lain tetap berjalan.
-- ---------------------------------------------------------------------------

create function privat.job_harian(p_hari_ini date default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_job text;
begin
  foreach v_job in array array[
    'privat.job_pengingat_jatuh_tempo', 'privat.job_nota_terlambat',
    'privat.job_lunas_otomatis', 'privat.job_kedaluwarsa'
  ] loop
    begin
      execute format('select %s($1)', v_job) using p_hari_ini;
    exception when others then
      raise warning 'job harian % gagal: %', v_job, sqlerrm;
    end;
  end loop;

  -- Label Sedang Merintis (migrasi label_reputasi). Dipanggil hanya bila sudah ada.
  if to_regprocedure('public.rawat_label_merintis()') is not null then
    begin
      execute 'select public.rawat_label_merintis()';
    exception when others then
      raise warning 'job harian rawat_label_merintis gagal: %', sqlerrm;
    end;
  end if;
end;
$$;

revoke execute on function
  privat.hari_ini_wib(), privat.rupiah(bigint), privat.tanggal_pendek(date),
  privat.pengaturan_angka(text, integer), privat.tandai_pengingat(text, uuid, integer),
  privat.job_pengingat_jatuh_tempo(date), privat.job_nota_terlambat(date),
  privat.job_lunas_otomatis(date), privat.job_kedaluwarsa(date), privat.job_harian(date)
from public, anon, authenticated;

-- 00.00 UTC = 07.00 WIB. cron.schedule dengan nama yang sama memperbarui jadwal lama.
select cron.schedule('titipjual-job-harian', '0 0 * * *', 'select privat.job_harian()');
