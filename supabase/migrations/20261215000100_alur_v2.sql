-- Alur v2 (docs/SERAH-TERIMA-TitipJual.md, 14 Des 2026), bagian 2.
--
-- Ringkasan perubahan dan cara memetakannya ke skema yang sudah ada:
--   * Kontrak dihapus dari alur. Toko memasang syarat titip (komisi minimal, lama titip, jadwal
--     bayar). Titipan pertama membuat kemitraan "diajukan" yang diterima atau ditolak toko;
--     titipan berikutnya langsung tercatat. Baris kontrak tetap dibuat otomatis sebagai catatan
--     jadwal bayar karena surat titip dan nota merujuknya, tetapi tidak lagi dirundingkan.
--   * Harga setor diisi UMKM per pengantaran dan wajib lolos komisi minimal toko:
--     harga setor <= harga jual x (100 - komisi) / 100.
--   * Kunjungan: laku = diantar - kembali. Semua sisa dibawa pulang. Dipetakan ke hitung sisa
--     lama dengan sisa akhir = 0, retur = dibuang (rugi), ditarik = kembali - dibuang,
--     sehingga konfirmasi, sanggah, revisi, nomor NT, pembayaran, dan tautan tetap memakai
--     fungsi yang sudah teruji.
--   * Tagihan: kunjungan terkonfirmasi dikelompokkan per (kemitraan, jatuh tempo). Jadwal
--     "tiap kunjungan" jatuh tempo hari konfirmasi; jadwal "mingguan" jatuh tempo hari bayar
--     berikutnya, dan pindah ke minggu depan bila tagihan hari itu sudah ditandai bayar.
--   * Kunjungan ke toko mandiri langsung dikonfirmasi (dicatat sepihak oleh UMKM).
--   * Baru: pengeluaran, penilaian toko/produk dari data nyata, foto nota, galeri foto.

-- ---------------------------------------------------------------------------
-- 1. Syarat titip toko, galeri, dan data tambahan
-- ---------------------------------------------------------------------------

-- Lama titip dan jadwal bayar ditentukan UMKM per kemitraan saat titip pertama (keputusan
-- pemilik 15 Des 2026), bukan syarat toko. Toko hanya memasang komisi, hari buka, dan galeri.
alter table public.toko
  add column hari_buka smallint[] not null default '{1,2,3,4,5,6,7}',
  add column foto_paths text[] not null default '{}' check (cardinality(foto_paths) <= 8);

alter table public.toko
  add constraint toko_hari_buka_sah check (hari_buka <@ '{1,2,3,4,5,6,7}'::smallint[]);

update public.toko set komisi_persen = 20 where komisi_persen is null;

grant insert (hari_buka, foto_paths), update (hari_buka, foto_paths) on public.toko to authenticated;

-- Lama titip per kemitraan (toko terdaftar dan toko mandiri). Kosong = mengikuti masa simpan produk.
-- Hanya diubah lewat RPC, jadi tidak ada hak kolom untuk klien.
alter table public.kemitraan
  add column lama_titip_hari smallint check (lama_titip_hari between 1 and 60);

alter table public.produk
  add column foto_paths text[] not null default '{}' check (cardinality(foto_paths) <= 8);
grant insert (foto_paths), update (foto_paths) on public.produk to authenticated;


-- Omzet dan lama usaha tidak lagi ditanya saat onboarding. Label memakai pendapatan tercatat;
-- UMKM tanpa isian lama usaha dianggap usaha rintisan (syarat usia usaha terpenuhi).
alter table public.umkm_privat alter column rentang_omzet drop not null;
alter table public.umkm alter column lama_usaha drop not null;

-- Foto nota toko mandiri yang dibaca AI, disimpan sebagai bukti kunjungan.
alter table public.nota
  add column foto_nota_path text
    check (foto_nota_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$');

-- Kontrak sekarang mendukung jadwal mingguan: jatuh_tempo_hari = hari ISO (1 Senin … 7 Minggu).
alter table public.kontrak drop constraint kontrak_jatuh_tempo_sesuai;
alter table public.kontrak add constraint kontrak_jatuh_tempo_sesuai check (
  case jenis_jatuh_tempo
    when 'saat_kunjungan' then jatuh_tempo_hari is null and jatuh_tempo_tanggal is null
    when 'h_plus' then
      jatuh_tempo_hari is not null and jatuh_tempo_hari between 1 and 90 and jatuh_tempo_tanggal is null
    when 'tanggal_tetap' then
      jatuh_tempo_tanggal is not null and jatuh_tempo_tanggal between 1 and 28 and jatuh_tempo_hari is null
    when 'mingguan' then
      jatuh_tempo_hari is not null and jatuh_tempo_hari between 1 and 7 and jatuh_tempo_tanggal is null
  end
);

insert into public.pengaturan (kunci, nilai, keterangan) values
  ('label_omzet_maks', '25000000', 'Syarat label: pendapatan tercatat 30 hari terakhir paling banyak sekian rupiah.'),
  ('penilaian_minimal_kunjungan', '5', 'Penilaian toko/produk tampil bila ada minimal sekian kunjungan dalam periode.'),
  ('penilaian_minimal_umkm', '3', 'Penilaian toko tampil bila ada minimal sekian UMKM berbeda.'),
  ('saran_cadangan_persen', '10', 'Cadangan saran produksi di atas rata-rata laku (persen).'),
  ('saran_minggu', '4', 'Jumlah minggu terakhir untuk rata-rata saran produksi.'),
  ('saran_minimal_kunjungan', '3', 'Saran produksi muncul setelah sekian kunjungan.'),
  ('baca_nota_per_hari', '30', 'Batas foto nota yang dibaca AI per UMKM per hari.')
on conflict (kunci) do nothing;

-- ---------------------------------------------------------------------------
-- 2. Pembantu
-- ---------------------------------------------------------------------------

-- UUID turunan yang tetap untuk masukan yang sama (kunci idempoten isi ulang).
create function privat.uuid_turunan(p_dasar uuid, p_label text)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select md5(p_dasar::text || ':' || p_label)::uuid;
$$;

-- Tanggal ambil sisa: mulai + hari, dimajukan ke hari buka terakhir sebelumnya bila toko tutup.
create function privat.tanggal_ambil(p_mulai date, p_hari integer, p_hari_buka smallint[])
returns date
language plpgsql
immutable
set search_path = ''
as $$
declare
  v date := p_mulai + greatest(p_hari, 1);
begin
  if p_hari_buka is null or cardinality(p_hari_buka) = 0 then
    return v;
  end if;
  while v > p_mulai and not (extract(isodow from v)::smallint = any (p_hari_buka)) loop
    v := v - 1;
  end loop;
  return v;
end;
$$;

-- Tulis satu pengantaran (surat titip + item) untuk kemitraan yang sudah dikunci pemanggil.
-- p_item = [{"produk_id": uuid, "jumlah": 1..100000, "harga_setor": rupiah}]
create function privat.tulis_pengantaran(
  p_m public.kemitraan,
  p_item jsonb,
  p_lat double precision,
  p_lng double precision,
  p_akurasi numeric,
  p_catatan text,
  p_id_permintaan uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
  v_lama public.surat_titip;
  v_kontrak uuid;
  v_komisi integer;
  v_lama_titip integer;
  v_hari_buka smallint[];
  v_pin extensions.geography;
  v_lokasi extensions.geography;
  v_catatan text := nullif(trim(p_catatan), '');
  v_hari_ini date := privat.hari_ini_wib();
  v_id uuid;
  v_jumlah integer;
  v_kosong integer;
  v_salah_jumlah integer;
  v_unik integer;
  v_cocok integer;
  v_teks text;
  v_r record;
begin
  select * into v_lama from public.surat_titip where id_permintaan = p_id_permintaan;
  if found then
    if v_lama.dibuat_oleh = v_saya and v_lama.kemitraan_id = p_m.id then
      return v_lama.id;
    end if;
    raise exception 'Kode permintaan sudah dipakai. Muat ulang halaman.' using errcode = '23505';
  end if;

  if p_m.toko_id is not null then
    select coalesce(t.komisi_persen, 0), t.hari_buka, t.lokasi
      into v_komisi, v_hari_buka, v_pin
      from public.toko t where t.id = p_m.toko_id;
  else
    select 0, null::smallint[], tm.lokasi
      into v_komisi, v_hari_buka, v_pin
      from public.toko_mandiri tm where tm.id = p_m.toko_mandiri_id;
  end if;
  v_lama_titip := p_m.lama_titip_hari;

  select k.id into v_kontrak
    from public.kontrak k
   where k.kemitraan_id = p_m.id
   order by (k.berlaku_sejak is not null) desc, k.versi desc
   limit 1;
  if v_kontrak is null then
    raise exception 'Data titipan toko ini belum lengkap.' using errcode = 'P0001';
  end if;

  if p_item is null or jsonb_typeof(p_item) <> 'array' or jsonb_array_length(p_item) = 0 then
    raise exception 'Isi minimal satu produk yang dititip.' using errcode = '22023';
  end if;
  v_jumlah := jsonb_array_length(p_item);
  if v_jumlah > 30 then
    raise exception 'Satu titipan paling banyak berisi 30 produk.' using errcode = '22023';
  end if;

  begin
    -- Harga jual dan harga setor selalu diambil dari Produk saya (sama untuk semua toko,
    -- keputusan pemilik 15 Des 2026). Kolom harga_setor dari klien, bila ada, diabaikan.
    select count(*) filter (where x.produk_id is null or x.jumlah is null),
           count(*) filter (where x.jumlah <> trunc(x.jumlah) or x.jumlah not between 1 and 100000),
           count(distinct x.produk_id),
           count(p.id)
      into v_kosong, v_salah_jumlah, v_unik, v_cocok
      from jsonb_to_recordset(p_item) as x(produk_id uuid, jumlah numeric)
      left join public.produk p on p.id = x.produk_id and p.umkm_id = p_m.umkm_id;
  exception when others then
    raise exception 'Isian titipan tidak valid. Periksa produk dan jumlah.'
      using errcode = '22023';
  end;

  if v_kosong > 0 then
    raise exception 'Isi produk dan jumlah setiap barang.' using errcode = '22023';
  end if;
  if v_salah_jumlah > 0 then
    raise exception 'Jumlah setiap barang harus bilangan bulat antara 1 dan 100.000.' using errcode = '22023';
  end if;
  if v_unik <> v_jumlah then
    raise exception 'Ada produk yang tercantum lebih dari sekali.' using errcode = '22023';
  end if;
  if v_cocok <> v_jumlah then
    raise exception 'Ada produk yang bukan milikmu.' using errcode = '22023';
  end if;

  select string_agg(p.nama, ', ' order by p.nama) into v_teks
    from jsonb_to_recordset(p_item) as x(produk_id uuid)
    join public.produk p on p.id = x.produk_id
   where not p.aktif;
  if v_teks is not null then
    raise exception '% sedang nonaktif. Aktifkan lagi di Produk saya untuk menitipkannya.', v_teks
      using errcode = '22023';
  end if;

  -- Komisi toko = syarat cocok: harga setor produk <= harga jual x (100 - komisi) / 100.
  -- Contoh: jual Rp12.000, setor Rp9.600 memberi toko 20%; toko yang minta 25% menolak.
  select p.nama, floor((p.harga_jual - p.harga_setor_standar) * 100.0 / p.harga_jual)::integer as beri
    into v_r
    from jsonb_to_recordset(p_item) as x(produk_id uuid)
    join public.produk p on p.id = x.produk_id
   where p.harga_setor_standar > floor(p.harga_jual * (100 - v_komisi) / 100.0)
   order by p.nama
   limit 1;
  if found then
    raise exception '%: toko ini minta komisi minimal %, harga produkmu memberi toko %. Ubah harga di Produk saya.',
      v_r.nama, v_komisi || '%', greatest(v_r.beri, 0) || '%' using errcode = '22023';
  end if;

  if v_catatan is not null and char_length(v_catatan) > 500 then
    raise exception 'Catatan paling panjang 500 huruf.' using errcode = '22023';
  end if;

  v_lokasi := privat.titik_dari(p_lat, p_lng);
  if p_akurasi is not null and (p_akurasi < 0 or p_akurasi > 1000000) then
    raise exception 'Akurasi lokasi tidak valid.' using errcode = '22023';
  end if;

  begin
    insert into public.surat_titip (
      kemitraan_id, kontrak_id, lokasi, akurasi_m, status_lokasi, catatan, dibuat_oleh, id_permintaan
    )
    values (
      p_m.id, v_kontrak, v_lokasi, case when v_lokasi is not null then round(p_akurasi, 1) end,
      privat.status_lokasi_kunjungan(v_lokasi, case when v_lokasi is not null then p_akurasi end, v_pin),
      v_catatan, v_saya, p_id_permintaan
    )
    returning id into v_id;
  exception when unique_violation then
    select * into v_lama from public.surat_titip where id_permintaan = p_id_permintaan;
    if v_lama.dibuat_oleh = v_saya and v_lama.kemitraan_id = p_m.id then
      return v_lama.id;
    end if;
    raise exception 'Kode permintaan sudah dipakai. Muat ulang halaman.' using errcode = '23505';
  end;

  -- Masa titip = yang lebih pendek antara lama titip kemitraan dan masa simpan produk.
  insert into public.surat_titip_item (
    surat_titip_id, produk_id, jumlah, sisa, kedaluwarsa, harga_jual, harga_setor
  )
  select v_id, x.produk_id, x.jumlah::integer, x.jumlah::integer,
         privat.tanggal_ambil(
           v_hari_ini, least(coalesce(v_lama_titip, p.masa_simpan_hari), p.masa_simpan_hari), v_hari_buka),
         p.harga_jual, p.harga_setor_standar
    from jsonb_to_recordset(p_item) as x(produk_id uuid, jumlah numeric)
    join public.produk p on p.id = x.produk_id;

  return v_id;
end;
$$;

-- Ubah isian kunjungan (kembali, dibuang) menjadi isian hitung sisa lama
-- (sisa akhir 0, retur = dibuang, ditarik = kembali - dibuang), setelah memeriksa batasnya.
-- p_item/p_sisa_awal: barang yang dihitung pada kunjungan ini.
-- Isian kunjungan per produk (keputusan pemilik 16 Des: kunjungan sebagian, sisa boleh tetap di rak):
--   {produk_id, tetap, kembali}: tetap = sisa yang ditinggal di rak, kembali = dibawa pulang.
--   Dipetakan ke mesin hitung sisa: sisa_akhir = tetap, retur = 0, ditarik = kembali. Laku = di rak
--   − tetap − kembali. Produk yang tidak ada di isian tidak tersentuh (tidak masuk nota).
--   * Barang yang masa titipnya habis (kedaluwarsa = tanggal ambil <= p_tanggal) wajib dibawa pulang:
--     tetap <= jumlah barang produk itu yang masa titipnya belum habis.
--   * Produk yang punya barang dengan masa titip habis wajib dihitung.
--   * p_wajib_semua (revisi): semua produk pada daftar item wajib diisi lagi.
-- Contoh: Keripik 30 di rak, masa titip belum habis, tetap 12, kembali 0 → laku 18.
create function privat.isian_kunjungan(
  p_hitung jsonb,
  p_item uuid[],
  p_sisa_awal integer[],
  p_tanggal date,
  p_wajib_semua boolean default false
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_r record;
  v_kendala text;
  v_hasil jsonb;
begin
  if p_hitung is null or jsonb_typeof(p_hitung) <> 'array' or jsonb_array_length(p_hitung) = 0 then
    raise exception 'Pilih minimal satu produk yang dihitung.' using errcode = '22023';
  end if;
  begin
    perform 1 from jsonb_to_recordset(p_hitung) as x(produk_id uuid, tetap numeric, kembali numeric);
  exception when others then
    raise exception 'Isian kunjungan tidak valid. Periksa jumlah masih di rak dan dibawa pulang.' using errcode = '22023';
  end;
  if exists (
    select 1 from jsonb_to_recordset(p_hitung) as x(produk_id uuid, tetap numeric, kembali numeric)
     where x.produk_id is null or x.kembali is null
        or x.kembali <> trunc(x.kembali) or x.kembali < 0
        or coalesce(x.tetap, 0) <> trunc(coalesce(x.tetap, 0)) or coalesce(x.tetap, 0) < 0
  ) then
    raise exception 'Jumlah masih di rak dan dibawa pulang harus bilangan bulat 0 atau lebih.' using errcode = '22023';
  end if;

  -- Stok per produk (rak): di rak, dan yang masa titipnya sudah habis pada p_tanggal.
  with rak as (
    select i.produk_id, p.nama, sum(t.sisa_awal)::integer as di_rak,
           coalesce(sum(t.sisa_awal) filter (where i.kedaluwarsa <= p_tanggal), 0)::integer as habis
      from unnest(p_item, p_sisa_awal) as t(item_id, sisa_awal)
      join public.surat_titip_item i on i.id = t.item_id
      join public.produk p on p.id = i.produk_id
     where t.sisa_awal > 0
     group by i.produk_id, p.nama
  )
  select r.nama, r.di_rak into v_r
    from jsonb_to_recordset(p_hitung) as x(produk_id uuid, tetap numeric, kembali numeric)
    join rak r on r.produk_id = x.produk_id
   where coalesce(x.tetap, 0) + x.kembali > r.di_rak
   order by r.nama
   limit 1;
  if found then
    raise exception '%: masih di rak dan dibawa pulang paling banyak % jumlahnya.', v_r.nama, v_r.di_rak
      using errcode = '22023';
  end if;

  with rak as (
    select i.produk_id, p.nama, sum(t.sisa_awal)::integer as di_rak,
           coalesce(sum(t.sisa_awal) filter (where i.kedaluwarsa <= p_tanggal), 0)::integer as habis
      from unnest(p_item, p_sisa_awal) as t(item_id, sisa_awal)
      join public.surat_titip_item i on i.id = t.item_id
      join public.produk p on p.id = i.produk_id
     where t.sisa_awal > 0
     group by i.produk_id, p.nama
  )
  select r.nama, r.habis into v_r
    from jsonb_to_recordset(p_hitung) as x(produk_id uuid, tetap numeric, kembali numeric)
    join rak r on r.produk_id = x.produk_id
   where coalesce(x.tetap, 0) > r.di_rak - r.habis
   order by r.nama
   limit 1;
  if found then
    raise exception '%: % barang sudah habis masa titipnya, bawa pulang.', v_r.nama, v_r.habis
      using errcode = '22023';
  end if;

  with rak as (
    select i.produk_id, p.nama, sum(t.sisa_awal)::integer as di_rak,
           coalesce(sum(t.sisa_awal) filter (where i.kedaluwarsa <= p_tanggal), 0)::integer as habis
      from unnest(p_item, p_sisa_awal) as t(item_id, sisa_awal)
      join public.surat_titip_item i on i.id = t.item_id
      join public.produk p on p.id = i.produk_id
     where t.sisa_awal > 0
     group by i.produk_id, p.nama
  )
  -- Produk yang masih di nota belum dikonfirmasi tidak diwajibkan (ia belum bisa dihitung lagi).
  select string_agg(r.nama, ', ' order by r.nama) into v_kendala
    from rak r
   where (p_wajib_semua
          or (r.habis > 0 and not exists (
                select 1
                  from public.surat_titip_item i2
                  join public.surat_titip s2 on s2.id = i2.surat_titip_id
                  join public.nota n on n.kemitraan_id = s2.kemitraan_id
                  join public.nota_versi nv on nv.nota_id = n.id and nv.versi = n.versi_berlaku
                  join public.nota_input ni on ni.nota_versi_id = nv.id
                 where i2.id = any (p_item) and i2.produk_id = r.produk_id
                   and n.status in ('menunggu_konfirmasi', 'disanggah')
                   and ni.produk_id = r.produk_id)))
     and not exists (
       select 1 from jsonb_to_recordset(p_hitung) as x(produk_id uuid) where x.produk_id = r.produk_id);
  if v_kendala is not null then
    if p_wajib_semua then
      raise exception 'Isi juga hitungan %.', v_kendala using errcode = '22023';
    end if;
    raise exception 'Masa titip % sudah habis. Hitung dan bawa pulang sisanya.', v_kendala using errcode = '22023';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'produk_id', x.produk_id,
           'sisa_akhir', coalesce(x.tetap, 0),
           'retur', 0,
           'ditarik', x.kembali)), '[]'::jsonb)
    into v_hasil
    from jsonb_to_recordset(p_hitung) as x(produk_id uuid, tetap integer, kembali integer);
  return v_hasil;
end;
$$;

revoke execute on function
  privat.uuid_turunan(uuid, text),
  privat.tanggal_ambil(date, integer, smallint[]),
  privat.tulis_pengantaran(public.kemitraan, jsonb, double precision, double precision, numeric, text, uuid),
  privat.isian_kunjungan(jsonb, uuid[], integer[], date, boolean)
  from public, anon, authenticated;

-- Isian hitung sisa tanpa syarat "semua produk" (keputusan 16 Des). Selebihnya sama dengan
-- 20261211160215_konfirmasi_revisi.sql.
create or replace function privat.periksa_isian_hitung(p_item uuid[], p_sisa_awal integer[], p_input jsonb)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_jumlah integer;
  v_unik integer;
  v_kosong integer;
  v_salah integer;
  v_kendala text;
  v_r record;
begin
  if p_input is null or jsonb_typeof(p_input) <> 'array' then
    raise exception 'Isi hitungan setiap produk yang ada di rak.' using errcode = '22023';
  end if;

  begin
    select count(*),
           count(distinct x.produk_id),
           count(*) filter (where x.produk_id is null or x.sisa_akhir is null
                              or x.retur is null or x.ditarik is null),
           count(*) filter (where x.sisa_akhir <> trunc(x.sisa_akhir) or x.sisa_akhir not between 0 and 100000
                              or x.retur <> trunc(x.retur) or x.retur not between 0 and 100000
                              or x.ditarik <> trunc(x.ditarik) or x.ditarik not between 0 and 100000)
      into v_jumlah, v_unik, v_kosong, v_salah
      from jsonb_to_recordset(p_input) as x(produk_id uuid, sisa_akhir numeric, retur numeric, ditarik numeric);
  exception when others then
    raise exception 'Isian hitung sisa tidak valid. Periksa produk, sisa akhir, retur, dan ditarik.'
      using errcode = '22023';
  end;

  if v_kosong > 0 then
    raise exception 'Isi sisa akhir, retur, dan ditarik untuk setiap produk.' using errcode = '22023';
  end if;
  if v_salah > 0 then
    raise exception 'Sisa akhir, retur, dan ditarik harus bilangan bulat 0 atau lebih.' using errcode = '22023';
  end if;
  if v_unik <> v_jumlah then
    raise exception 'Ada produk yang tercantum lebih dari sekali.' using errcode = '22023';
  end if;

  -- Stok per produk dari daftar item (item dengan sisa awal > 0).
  if exists (
    select 1 from jsonb_to_recordset(p_input) as x(produk_id uuid)
     where not exists (
       select 1
         from unnest(p_item, p_sisa_awal) as t(item_id, sisa_awal)
         join public.surat_titip_item i on i.id = t.item_id
        where t.sisa_awal > 0 and i.produk_id = x.produk_id)
  ) then
    raise exception 'Ada produk yang tidak punya barang di rak toko ini.' using errcode = '22023';
  end if;

  -- Keputusan 11 Des (setiap produk wajib diisi) digantikan keputusan 16 Des: kunjungan boleh
  -- menghitung sebagian produk; aturan wajib hitung ada di privat.isian_kunjungan.
  select p.nama, x.sisa_akhir + x.retur + x.ditarik as diisi, s.di_rak into v_r
    from jsonb_to_recordset(p_input) as x(produk_id uuid, sisa_akhir numeric, retur numeric, ditarik numeric)
    join (select i.produk_id, sum(t.sisa_awal) as di_rak
            from unnest(p_item, p_sisa_awal) as t(item_id, sisa_awal)
            join public.surat_titip_item i on i.id = t.item_id
           where t.sisa_awal > 0
           group by i.produk_id) s on s.produk_id = x.produk_id
    join public.produk p on p.id = x.produk_id
   where x.sisa_akhir + x.retur + x.ditarik > s.di_rak
   order by p.nama
   limit 1;
  if found then
    raise exception '%: sisa akhir, retur, dan ditarik (%) melebihi barang di rak (%).',
      v_r.nama, v_r.diisi, v_r.di_rak using errcode = '22023';
  end if;
end;
$$;

revoke execute on function privat.periksa_isian_hitung(uuid[], integer[], jsonb) from public, anon, authenticated;

-- Keputusan 16 Des: nota yang menunggu konfirmasi atau disanggah hanya mengunci produk yang ada
-- di versinya. catat_kunjungan mengisi setelan transaksi titipjual.produk_hitung (daftar produk_id
-- dipisah koma); bila kosong (pemanggil lama), semua nota terbuka tetap menghalangi seperti 10 Des.
-- Aman karena stok item hanya berubah saat konfirmasi, dan konfirmasi memeriksa sisa awal tiap item.
-- Contoh: NT-0101 (Donat) menunggu konfirmasi; kunjungan yang hanya menghitung Keripik tetap boleh.
create or replace function privat.pastikan_tidak_ada_nota_terbuka(p_kemitraan_id uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_produk text := nullif(current_setting('titipjual.produk_hitung', true), '');
  v_nomor text;
  v_status public.status_nota;
  v_nama text;
begin
  if v_produk is null then
    select n.nomor, n.status into v_nomor, v_status
      from public.nota n
     where n.kemitraan_id = p_kemitraan_id
       and n.status in ('menunggu_konfirmasi', 'disanggah')
     order by n.dihitung_pada, n.nomor
     limit 1;
    if not found then
      return;
    end if;
    if v_status = 'menunggu_konfirmasi' then
      raise exception 'Nota % masih menunggu konfirmasi toko. Selesaikan dulu sebelum menghitung sisa lagi.',
        v_nomor using errcode = 'P0001';
    end if;
    raise exception 'Nota % sedang disanggah toko. Revisi atau selesaikan dulu sebelum menghitung sisa lagi.',
      v_nomor using errcode = 'P0001';
  end if;

  select n.nomor, n.status, p.nama into v_nomor, v_status, v_nama
    from public.nota n
    join public.nota_versi nv on nv.nota_id = n.id and nv.versi = n.versi_berlaku
    join public.nota_input ni on ni.nota_versi_id = nv.id
    join public.produk p on p.id = ni.produk_id
   where n.kemitraan_id = p_kemitraan_id
     and n.status in ('menunggu_konfirmasi', 'disanggah')
     and ni.produk_id::text = any (string_to_array(v_produk, ','))
   order by n.dihitung_pada, n.nomor, p.nama
   limit 1;
  if not found then
    return;
  end if;
  if v_status = 'menunggu_konfirmasi' then
    raise exception '% masih di nota % yang menunggu konfirmasi toko. Hitung produk lain dulu, atau tunggu toko mengonfirmasi.',
      v_nama, v_nomor using errcode = 'P0001';
  end if;
  raise exception '% masih di nota % yang disanggah toko. Revisi nota itu dulu.',
    v_nama, v_nomor using errcode = 'P0001';
end;
$$;

revoke execute on function privat.pastikan_tidak_ada_nota_terbuka(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Titipan pertama: kirim (UMKM), terima atau tolak (toko)
-- ---------------------------------------------------------------------------

create function public.kirim_titipan(
  p_toko_id uuid,
  p_item jsonb,
  p_lat double precision,
  p_lng double precision,
  p_akurasi numeric,
  p_catatan text,
  p_id_permintaan uuid,
  -- Hanya dipakai pada titipan pertama: syarat yang ditentukan UMKM lalu diterima/ditolak toko.
  p_lama_titip integer default null,
  p_jadwal_bayar text default 'tiap_kunjungan',
  p_hari_bayar integer default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
  v_t public.toko;
  v_m public.kemitraan;
  v_lama public.surat_titip;
  v_kontrak uuid;
  v_surat uuid;
  v_baru boolean := false;
  v_jumlah integer;
begin
  if v_saya is null or (select privat.peran_saya()) is distinct from 'umkm'
     or not exists (select 1 from public.umkm where id = v_saya) then
    raise exception 'Hanya akun UMKM yang dapat menitip barang.' using errcode = '42501';
  end if;
  if p_id_permintaan is null then
    raise exception 'Permintaan tidak memiliki kode unik. Muat ulang halaman.' using errcode = '22023';
  end if;

  select * into v_lama from public.surat_titip where id_permintaan = p_id_permintaan;
  if found then
    if v_lama.dibuat_oleh = v_saya then
      return v_lama.kemitraan_id;
    end if;
    raise exception 'Kode permintaan sudah dipakai. Muat ulang halaman.' using errcode = '23505';
  end if;

  select * into v_t from public.toko where id = p_toko_id;
  if not found then
    raise exception 'Toko tidak ditemukan.' using errcode = 'P0001';
  end if;

  -- Dua titipan pertama ke toko yang sama tidak boleh berjalan bersamaan.
  perform pg_advisory_xact_lock(hashtextextended(v_saya::text || ':' || p_toko_id::text, 0));

  select * into v_m from public.kemitraan
   where umkm_id = v_saya and toko_id = p_toko_id and status in ('diajukan', 'aktif')
   for update;
  if found and v_m.status = 'diajukan' then
    raise exception 'Titipan pertamamu ke toko ini masih menunggu jawaban toko.' using errcode = 'P0001';
  end if;

  if not found then
    if not v_t.menerima_titipan then
      raise exception 'Toko ini sedang tidak menerima titipan.' using errcode = 'P0001';
    end if;
    if p_jadwal_bayar is null or p_jadwal_bayar not in ('tiap_kunjungan', 'mingguan') then
      raise exception 'Pilih jadwal bayar.' using errcode = '22023';
    end if;
    if (p_jadwal_bayar = 'mingguan') <> (p_hari_bayar is not null)
       or (p_hari_bayar is not null and p_hari_bayar not between 1 and 7) then
      raise exception 'Pilih hari bayar untuk jadwal mingguan.' using errcode = '22023';
    end if;
    if p_lama_titip is not null and p_lama_titip not between 1 and 60 then
      raise exception 'Lama titip harus 1 sampai 60 hari.' using errcode = '22023';
    end if;
    insert into public.kemitraan (umkm_id, toko_id, status, lama_titip_hari)
    values (v_saya, p_toko_id, 'diajukan', p_lama_titip)
    returning * into v_m;

    -- Jadwal bayar pilihan UMKM, disetujui toko saat menerima titipan pertama.
    insert into public.kontrak (
      kemitraan_id, versi, jenis_jatuh_tempo, jatuh_tempo_hari, aturan_retur,
      diusulkan_oleh, disetujui_umkm_pada
    )
    values (
      v_m.id, 1,
      case when p_jadwal_bayar = 'mingguan' then 'mingguan' else 'saat_kunjungan' end::public.jenis_jatuh_tempo,
      case when p_jadwal_bayar = 'mingguan' then p_hari_bayar end,
      'Semua barang yang tidak laku dibawa pulang setiap kunjungan.', v_saya, now()
    )
    returning id into v_kontrak;
    v_baru := true;
  end if;

  v_surat := privat.tulis_pengantaran(v_m, p_item, p_lat, p_lng, p_akurasi, p_catatan, p_id_permintaan);

  if v_baru then
    insert into public.kontrak_item (kontrak_id, produk_id, harga_jual, harga_setor)
    select v_kontrak, i.produk_id, i.harga_jual, i.harga_setor
      from public.surat_titip_item i where i.surat_titip_id = v_surat;

    select count(*) into v_jumlah from public.surat_titip_item where surat_titip_id = v_surat;
    perform privat.kirim_notifikasi(
      p_toko_id, 'titipan_baru',
      'Titipan baru dari ' || (select u.nama_usaha from public.umkm u where u.id = v_saya),
      v_jumlah || ' produk menunggu kamu terima. Setelah diterima, titipan berikutnya langsung tercatat.',
      '/toko');
  end if;

  return v_m.id;
end;
$$;

-- Pengantaran tambahan ke toko mandiri (tanpa persetujuan siapa pun).
create function public.antar_toko_mandiri(
  p_kemitraan_id uuid,
  p_item jsonb,
  p_lat double precision,
  p_lng double precision,
  p_akurasi numeric,
  p_catatan text,
  p_id_permintaan uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
  v_m public.kemitraan;
begin
  if p_id_permintaan is null then
    raise exception 'Permintaan tidak memiliki kode unik. Muat ulang halaman.' using errcode = '22023';
  end if;
  select * into v_m from public.kemitraan where id = p_kemitraan_id for share;
  if not found or v_m.umkm_id is distinct from v_saya then
    raise exception 'Toko tidak ditemukan.' using errcode = '42501';
  end if;
  if v_m.status <> 'aktif' then
    raise exception 'Titipan hanya bisa dicatat untuk toko yang aktif.' using errcode = 'P0001';
  end if;
  return privat.tulis_pengantaran(v_m, p_item, p_lat, p_lng, p_akurasi, p_catatan, p_id_permintaan);
end;
$$;

-- Catat toko mandiri tanpa kesepakatan/kontrak (keputusan pemilik 15 Des 2026): cukup nama,
-- kontak, lokasi, dan lama titip. Bayar tiap kunjungan; harga setor diisi saat mengantar.
-- Baris kontrak tetap dibuat (berlaku langsung) karena pengantaran dan nota merujuknya.
create function public.tambah_toko_mandiri(
  p_nama text,
  p_nama_pemilik text default null,
  p_no_wa text default null,
  p_alamat text default null,
  p_lat double precision default null,
  p_lng double precision default null,
  p_catatan_toko text default null,
  p_lama_titip integer default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
  v_toko uuid;
  v_m uuid;
begin
  if v_saya is null or (select privat.peran_saya()) is distinct from 'umkm'
     or not exists (select 1 from public.umkm where id = v_saya) then
    raise exception 'Hanya UMKM yang sudah mengisi profil yang bisa mencatat toko mandiri.' using errcode = '42501';
  end if;
  if char_length(trim(coalesce(p_nama, ''))) not between 2 and 80 then
    raise exception 'Nama toko 2 sampai 80 huruf.' using errcode = '22023';
  end if;
  if p_lama_titip is not null and p_lama_titip not between 1 and 60 then
    raise exception 'Lama titip harus 1 sampai 60 hari.' using errcode = '22023';
  end if;
  if char_length(coalesce(p_catatan_toko, '')) > 500 then
    raise exception 'Catatan paling panjang 500 huruf.' using errcode = '22023';
  end if;

  insert into public.toko_mandiri (umkm_id, nama, nama_pemilik, no_wa, alamat, lokasi, catatan)
  values (
    v_saya, trim(p_nama), nullif(trim(p_nama_pemilik), ''), nullif(trim(p_no_wa), ''),
    nullif(trim(p_alamat), ''), privat.titik_dari(p_lat, p_lng), nullif(trim(p_catatan_toko), '')
  )
  returning id into v_toko;

  insert into public.kemitraan (umkm_id, toko_mandiri_id, status, lama_titip_hari)
  values (v_saya, v_toko, 'aktif', p_lama_titip)
  returning id into v_m;

  insert into public.kontrak (
    kemitraan_id, versi, jenis_jatuh_tempo, aturan_retur, diusulkan_oleh,
    disetujui_umkm_pada, disetujui_toko_pada, berlaku_sejak
  )
  values (
    v_m, 1, 'saat_kunjungan', 'Semua barang yang tidak laku dibawa pulang setiap kunjungan.', v_saya,
    now(), now(), now()
  );
  return v_m;
end;
$$;

create function public.terima_titipan(p_kemitraan_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
  v_m public.kemitraan := privat.kemitraan_untuk_diubah(p_kemitraan_id);
  v_nama text;
begin
  if v_saya is distinct from v_m.toko_id then
    raise exception 'Hanya toko tujuan yang dapat menerima titipan ini.' using errcode = '42501';
  end if;
  if v_m.status <> 'diajukan' then
    raise exception 'Titipan ini sudah dijawab.' using errcode = 'P0001';
  end if;

  update public.kemitraan set status = 'aktif' where id = v_m.id;
  update public.kontrak
     set disetujui_toko_pada = now(), berlaku_sejak = now()
   where kemitraan_id = v_m.id and berlaku_sejak is null;

  select t.nama into v_nama from public.toko t where t.id = v_m.toko_id;
  perform privat.kirim_notifikasi(
    v_m.umkm_id, 'titipan_diterima', v_nama || ' menerima titipanmu',
    'Barangmu sudah di rak. Titipan berikutnya ke toko ini langsung tercatat tanpa persetujuan.',
    '/umkm');
end;
$$;

create function public.tolak_titipan(p_kemitraan_id uuid, p_alasan text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
  v_m public.kemitraan := privat.kemitraan_untuk_diubah(p_kemitraan_id);
  v_alasan text := nullif(trim(p_alasan), '');
  v_nama text;
begin
  if v_saya is distinct from v_m.toko_id then
    raise exception 'Hanya toko tujuan yang dapat menolak titipan ini.' using errcode = '42501';
  end if;
  if v_m.status <> 'diajukan' then
    raise exception 'Titipan ini sudah dijawab.' using errcode = 'P0001';
  end if;
  if v_alasan is not null and char_length(v_alasan) > 500 then
    raise exception 'Alasan paling panjang 500 huruf.' using errcode = '22023';
  end if;

  update public.kemitraan set status = 'ditolak' where id = v_m.id;
  update public.kontrak
     set ditolak_pada = now(), ditolak_oleh = v_saya, alasan_tolak = v_alasan
   where kemitraan_id = v_m.id and berlaku_sejak is null and ditolak_pada is null;
  -- Barang tidak pernah masuk rak.
  update public.surat_titip_item i
     set sisa = 0
    from public.surat_titip s
   where s.id = i.surat_titip_id and s.kemitraan_id = v_m.id;

  select t.nama into v_nama from public.toko t where t.id = v_m.toko_id;
  perform privat.kirim_notifikasi(
    v_m.umkm_id, 'titipan_ditolak', v_nama || ' menolak titipanmu',
    coalesce('Alasan: ' || v_alasan, 'Kamu boleh menitip lagi atau mencari toko lain.'),
    '/umkm/cari');
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Kunjungan: hitung yang kembali, lalu isi ulang
-- ---------------------------------------------------------------------------

create function public.catat_kunjungan(
  p_kemitraan_id uuid,
  p_hitung jsonb,
  p_isi_ulang jsonb,
  p_lat double precision,
  p_lng double precision,
  p_akurasi numeric,
  p_catatan text,
  p_id_permintaan uuid,
  p_foto_nota text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
  v_m public.kemitraan;
  v_item uuid[];
  v_sisa_awal integer[];
  v_input jsonb;
  v_nota uuid;
  v_status public.status_nota;
  v_foto text := nullif(trim(p_foto_nota), '');
begin
  if p_id_permintaan is null then
    raise exception 'Permintaan tidak memiliki kode unik. Muat ulang halaman.' using errcode = '22023';
  end if;
  select * into v_m from public.kemitraan where id = p_kemitraan_id;
  if not found or v_saya is null or v_m.umkm_id is distinct from v_saya then
    raise exception 'Toko tidak ditemukan.' using errcode = '42501';
  end if;
  if v_foto is not null and (v_m.toko_mandiri_id is null or v_foto not like v_saya::text || '/%') then
    raise exception 'Foto nota tidak valid.' using errcode = '22023';
  end if;

  -- Pengiriman ulang: hitung_sisa mengembalikan nota lama; isi ulang memakai kode turunan.
  if not exists (select 1 from public.nota where id_permintaan = p_id_permintaan) then
    select array_agg(i.id order by i.id), array_agg(i.sisa order by i.id)
      into v_item, v_sisa_awal
      from public.surat_titip_item i
      join public.surat_titip s on s.id = i.surat_titip_id
     where s.kemitraan_id = v_m.id and i.sisa > 0;
    v_input := privat.isian_kunjungan(
      p_hitung, coalesce(v_item, '{}'), coalesce(v_sisa_awal, '{}'), privat.hari_ini_wib(), false);
  else
    v_input := '[]'::jsonb;
  end if;

  -- Nota yang belum dikonfirmasi hanya mengunci produknya sendiri (keputusan 16 Des): beri tahu
  -- privat.pastikan_tidak_ada_nota_terbuka produk mana yang dihitung kali ini (sebatas transaksi).
  perform set_config('titipjual.produk_hitung',
    coalesce((select string_agg(e->>'produk_id', ',') from jsonb_array_elements(v_input) e), ''), true);

  v_nota := public.hitung_sisa(
    p_kemitraan_id, v_input, p_lat, p_lng, p_akurasi, p_catatan, p_id_permintaan);

  if v_foto is not null then
    update public.nota set foto_nota_path = v_foto where id = v_nota and foto_nota_path is null;
  end if;

  if p_isi_ulang is not null and jsonb_typeof(p_isi_ulang) = 'array' and jsonb_array_length(p_isi_ulang) > 0 then
    perform 1 from public.kemitraan where id = v_m.id for share;
    perform privat.tulis_pengantaran(
      v_m, p_isi_ulang, p_lat, p_lng, p_akurasi, null, privat.uuid_turunan(p_id_permintaan, 'isi-ulang'));
  end if;

  -- Toko mandiri tidak punya akun: kunjungan dicatat sepihak dan langsung dikonfirmasi.
  if v_m.toko_mandiri_id is not null then
    select status into v_status from public.nota where id = v_nota;
    if v_status = 'menunggu_konfirmasi' then
      perform privat.konfirmasi_nota_inti(v_nota, 1, v_saya, false);
      delete from public.notifikasi
       where penerima_id = v_saya and jenis = 'nota_dikonfirmasi' and tautan = '/umkm/nota/' || v_nota;
    end if;
  end if;

  return v_nota;
end;
$$;

create function public.revisi_kunjungan(p_nota_id uuid, p_versi integer, p_hitung jsonb, p_alasan text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
  v_umkm uuid;
  v_item uuid[];
  v_sisa_awal integer[];
  v_tanggal date;
begin
  select k.umkm_id, (n.dihitung_pada at time zone 'Asia/Jakarta')::date into v_umkm, v_tanggal
    from public.nota n join public.kemitraan k on k.id = n.kemitraan_id
   where n.id = p_nota_id;
  if v_saya is null or v_umkm is distinct from v_saya then
    raise exception 'Kunjungan tidak ditemukan.' using errcode = '42501';
  end if;
  select array_agg(b.surat_titip_item_id order by b.surat_titip_item_id),
         array_agg(b.sisa_awal order by b.surat_titip_item_id)
    into v_item, v_sisa_awal
    from public.nota_baris b
    join public.nota_versi nv on nv.id = b.nota_versi_id
   where nv.nota_id = p_nota_id and nv.versi = 1;
  return public.revisi_hitung_sisa(
    p_nota_id, p_versi, privat.isian_kunjungan(p_hitung, v_item, v_sisa_awal, v_tanggal, true), p_alasan);
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. Jatuh tempo dan tagihan
-- ---------------------------------------------------------------------------

create or replace function privat.hitung_jatuh_tempo(
  p_kontrak public.kontrak,
  p_tanggal_terbit date,
  p_tanggal_dikonfirmasi date
)
returns date
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_hasil date;
  v_awal_bulan date := date_trunc('month', p_tanggal_terbit)::date;
  v_dasar date := coalesce(p_tanggal_dikonfirmasi, p_tanggal_terbit);
begin
  case p_kontrak.jenis_jatuh_tempo
    when 'saat_kunjungan' then
      v_hasil := p_tanggal_terbit;
    when 'h_plus' then
      v_hasil := p_tanggal_terbit + p_kontrak.jatuh_tempo_hari;
    when 'tanggal_tetap' then
      if extract(day from p_tanggal_terbit) <= p_kontrak.jatuh_tempo_tanggal then
        v_hasil := v_awal_bulan + (p_kontrak.jatuh_tempo_tanggal - 1);
      else
        v_hasil := (v_awal_bulan + interval '1 month')::date + (p_kontrak.jatuh_tempo_tanggal - 1);
      end if;
    when 'mingguan' then
      -- Hari bayar berikutnya pada atau setelah hari konfirmasi.
      v_hasil := v_dasar + ((p_kontrak.jatuh_tempo_hari - extract(isodow from v_dasar)::integer + 7) % 7);
  end case;
  if v_hasil is null then
    raise exception 'Aturan jatuh tempo kontrak tidak lengkap.' using errcode = '22023';
  end if;
  return greatest(v_hasil, p_tanggal_dikonfirmasi);
end;
$$;

-- Saat nota dikonfirmasi, jatuh tempo mengikuti jadwal bayar kemitraan (dipilih UMKM saat titip
-- pertama dan disetujui toko; kontrak "saat kunjungan" atau "mingguan").
-- Mingguan: bila tagihan pada hari itu sudah ditandai bayar, kunjungan masuk minggu depan.
create function privat.atur_jatuh_tempo_v2()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hari integer;
  v_k public.kontrak;
  v_dasar date := coalesce((new.dikonfirmasi_pada at time zone 'Asia/Jakarta')::date, privat.hari_ini_wib());
begin
  -- Kemitraan lama dengan jadwal H+X atau tanggal tetap tetap memakai hitungan lama.
  select * into v_k from public.kontrak where id = new.kontrak_id;
  if v_k.jenis_jatuh_tempo not in ('saat_kunjungan', 'mingguan') then
    return new;
  end if;
  v_hari := v_k.jatuh_tempo_hari;
  if v_k.jenis_jatuh_tempo = 'saat_kunjungan' or v_hari is null then
    new.jatuh_tempo := v_dasar;
    return new;
  end if;

  new.jatuh_tempo := v_dasar + ((v_hari - extract(isodow from v_dasar)::integer + 7) % 7);
  while exists (
    select 1 from public.nota n
     where n.kemitraan_id = new.kemitraan_id and n.id <> new.id and n.jatuh_tempo = new.jatuh_tempo
       and (n.status in ('dibayar_menurut_toko', 'bermasalah')
            or (n.status = 'lunas' and n.total_tagihan > 0))
  ) loop
    new.jatuh_tempo := new.jatuh_tempo + 7;
  end loop;
  return new;
end;
$$;

revoke execute on function privat.atur_jatuh_tempo_v2() from public, anon, authenticated;

create trigger nota_jatuh_tempo_v2
  before update of jatuh_tempo on public.nota
  for each row
  when (old.jatuh_tempo is null and new.jatuh_tempo is not null)
  execute function privat.atur_jatuh_tempo_v2();

-- Nota satu tagihan: kunjungan terkonfirmasi pada kemitraan dan jatuh tempo yang sama.
-- Tahap bayar nota: 1 = belum dibayar atau bermasalah (toko masih berutang), 2 = dibayar menurut
-- toko (menunggu UMKM), 3 = lunas. Nota yang belum dikonfirmasi tidak punya tahap.
create function privat.tahap_bayar(p_status public.status_nota)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case
    when p_status in ('belum_dibayar', 'bermasalah') then 1
    when p_status = 'dibayar_menurut_toko' then 2
    when p_status = 'lunas' then 3
  end;
$$;

-- Kunci pembayaran nota: waktu tanda bayar terakhir. Nota yang dibayar dengan satu tombol "Sudah
-- saya bayar" ditulis dalam satu transaksi sehingga waktunya sama persis (now() = waktu transaksi).
-- Nota tanpa catatan bayar memakai id-nya sendiri, jadi tidak tergabung dengan nota lain.
create function privat.kunci_bayar(p_nota_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select max(b.ditandai_pada)::text from public.pembayaran b where b.nota_id = p_nota_id),
                  p_nota_id::text);
$$;

-- Satu tagihan = kunjungan pada kemitraan dan jatuh tempo yang sama DAN tahap bayar yang sama.
-- Tanpa syarat tahap, kunjungan baru di hari yang sama akan tergabung dengan kunjungan yang sudah
-- lunas atau sudah ditandai bayar, sehingga "Uang sudah diterima" ikut melunasi kunjungan baru.
-- Yang sudah ditandai bayar atau lunas juga dipisah per pembayaran (keputusan 16 Des): dua kunjungan
-- yang dibayar terpisah menjadi dua tagihan, yang dibayar sekaligus tetap satu tagihan.
create function privat.nota_satu_tagihan(p_nota_id uuid)
returns setof public.nota
language sql
stable
security definer
set search_path = ''
as $$
  select n2.*
    from public.nota n
    join public.nota n2 on n2.kemitraan_id = n.kemitraan_id and n2.jatuh_tempo = n.jatuh_tempo
   where n.id = p_nota_id and n.jatuh_tempo is not null
     and privat.tahap_bayar(n2.status) = privat.tahap_bayar(n.status)
     and (privat.tahap_bayar(n.status) = 1 or privat.kunci_bayar(n2.id) = privat.kunci_bayar(n.id))
   order by n2.dihitung_pada, n2.id;
$$;

revoke execute on function privat.tahap_bayar(public.status_nota) from public, anon, authenticated;
revoke execute on function privat.nota_satu_tagihan(uuid) from public, anon, authenticated;
revoke execute on function privat.kunci_bayar(uuid) from public, anon, authenticated;

-- Toko menandai seluruh tagihan sudah dibayar. Bukti (opsional) dilampirkan ke nota acuan.
create function public.bayar_tagihan(
  p_nota_id uuid,
  p_metode public.metode_bayar,
  p_bukti_path text default null,
  p_catatan text default null
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
  v_n public.nota;
  v_jumlah integer := 0;
begin
  perform privat.pastikan_toko_nota(p_nota_id, 'menandai sudah bayar');
  for v_n in select * from privat.nota_satu_tagihan(p_nota_id) loop
    if v_n.status in ('belum_dibayar', 'bermasalah') then
      perform privat.tandai_sudah_bayar_inti(
        v_n.id, p_metode, case when v_n.id = p_nota_id then p_bukti_path end, p_catatan, v_saya, false);
      v_jumlah := v_jumlah + 1;
    end if;
  end loop;
  if v_jumlah = 0 then
    raise exception 'Tidak ada yang perlu dibayar pada tagihan ini.' using errcode = 'P0001';
  end if;
  return v_jumlah;
end;
$$;

-- UMKM menandai uang seluruh tagihan sudah diterima (lunas, final).
create function public.terima_tagihan(p_nota_id uuid, p_metode public.metode_bayar default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
  v_n public.nota;
  v_jumlah integer := 0;
begin
  perform privat.pastikan_umkm_nota(p_nota_id, 'menandai uang sudah diterima');
  for v_n in select * from privat.nota_satu_tagihan(p_nota_id) loop
    if v_n.status in ('dibayar_menurut_toko', 'belum_dibayar', 'bermasalah') then
      perform privat.uang_sudah_diterima_inti(
        v_n.id, case when v_n.status = 'dibayar_menurut_toko' then null else coalesce(p_metode, 'tunai') end,
        v_saya, false);
      v_jumlah := v_jumlah + 1;
    end if;
  end loop;
  if v_jumlah = 0 then
    raise exception 'Tagihan ini sudah lunas.' using errcode = 'P0001';
  end if;
  return v_jumlah;
end;
$$;

-- UMKM menyatakan uang yang ditandai toko belum diterima.
create function public.tolak_bayar_tagihan(p_nota_id uuid, p_alasan text default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
  v_n public.nota;
  v_jumlah integer := 0;
begin
  perform privat.pastikan_umkm_nota(p_nota_id, 'menandai uang belum diterima');
  for v_n in select * from privat.nota_satu_tagihan(p_nota_id) loop
    if v_n.status = 'dibayar_menurut_toko' then
      perform privat.belum_diterima_inti(v_n.id, p_alasan, v_saya, false);
      v_jumlah := v_jumlah + 1;
    end if;
  end loop;
  if v_jumlah = 0 then
    raise exception 'Toko belum menandai tagihan ini sudah dibayar.' using errcode = 'P0001';
  end if;
  return v_jumlah;
end;
$$;

-- ---------------------------------------------------------------------------
-- 6. Toko mandiri: jadwal tiap kunjungan atau mingguan
-- ---------------------------------------------------------------------------

create or replace function privat.tulis_versi_kontrak(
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
    raise exception 'Satu kesepakatan paling banyak berisi 30 produk.' using errcode = '22023';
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
  if p_jenis = 'mingguan' and (p_hari is null or p_hari not between 1 and 7) then
    raise exception 'Pilih hari bayar mingguan.' using errcode = '22023';
  end if;

  select coalesce(max(k.versi), 0) + 1 into v_versi
    from public.kontrak k where k.kemitraan_id = p_kemitraan.id;

  insert into public.kontrak (
    kemitraan_id, versi, jenis_jatuh_tempo, jatuh_tempo_hari, jatuh_tempo_tanggal,
    aturan_retur, catatan, diusulkan_oleh, disetujui_umkm_pada, disetujui_toko_pada, berlaku_sejak
  )
  values (
    p_kemitraan.id, v_versi, p_jenis,
    case when p_jenis in ('h_plus', 'mingguan') then p_hari end,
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

-- ---------------------------------------------------------------------------
-- 7. Pengeluaran (akuntansi sederhana UMKM dan toko)
-- ---------------------------------------------------------------------------

create table public.pengeluaran (
  id uuid primary key default gen_random_uuid(),
  pemilik_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  tanggal date not null default ((now() at time zone 'Asia/Jakarta')::date),
  kategori text not null check (kategori in ('transport', 'kemasan', 'bahan', 'lainnya')),
  jumlah bigint not null check (jumlah between 1 and 1000000000),
  catatan text check (char_length(catatan) <= 200),
  dibuat_pada timestamptz not null default now(),
  check (kategori <> 'lainnya' or char_length(trim(coalesce(catatan, ''))) > 0)
);
create index pengeluaran_pemilik_idx on public.pengeluaran (pemilik_id, tanggal desc);

alter table public.pengeluaran enable row level security;
revoke all on public.pengeluaran from anon, authenticated;
grant select, delete on public.pengeluaran to authenticated;
grant insert (tanggal, kategori, jumlah, catatan) on public.pengeluaran to authenticated;
grant all on public.pengeluaran to service_role;

create policy "pengeluaran milik sendiri: baca" on public.pengeluaran
  for select to authenticated using (pemilik_id = (select auth.uid()));
create policy "pengeluaran milik sendiri: tambah" on public.pengeluaran
  for insert to authenticated with check (pemilik_id = (select auth.uid()));
create policy "pengeluaran milik sendiri: hapus" on public.pengeluaran
  for delete to authenticated using (pemilik_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- 8. Foto nota (AI): pola nota per toko mandiri, log pemakaian, dan bucket bukti
-- ---------------------------------------------------------------------------

create table public.pola_nota (
  toko_mandiri_id uuid primary key references public.toko_mandiri (id) on delete cascade,
  umkm_id uuid not null default auth.uid() references public.umkm (id) on delete cascade,
  -- Contoh: {"Pisang ckl": {"produk_id": "...", "arti": "laku"}}
  pola jsonb not null default '{}' check (jsonb_typeof(pola) = 'object' and pg_column_size(pola) <= 20000),
  diubah_pada timestamptz not null default now()
);
alter table public.pola_nota enable row level security;
revoke all on public.pola_nota from anon, authenticated;
grant select, insert (toko_mandiri_id, pola, diubah_pada), update (toko_mandiri_id, pola, diubah_pada), delete on public.pola_nota to authenticated;
grant all on public.pola_nota to service_role;
create policy "pola nota milik sendiri" on public.pola_nota
  for all to authenticated
  using (umkm_id = (select auth.uid()))
  with check (
    umkm_id = (select auth.uid())
    and exists (select 1 from public.toko_mandiri tm
                 where tm.id = toko_mandiri_id and tm.umkm_id = (select auth.uid()))
  );

create table public.baca_nota_log (
  id bigint generated always as identity primary key,
  umkm_id uuid not null default auth.uid() references public.umkm (id) on delete cascade,
  berhasil boolean not null default false,
  dibuat_pada timestamptz not null default now()
);
create index baca_nota_log_umkm_idx on public.baca_nota_log (umkm_id, dibuat_pada desc);
alter table public.baca_nota_log enable row level security;
revoke all on public.baca_nota_log from anon, authenticated;
grant select on public.baca_nota_log to authenticated;
grant insert (berhasil) on public.baca_nota_log to authenticated;
grant all on public.baca_nota_log to service_role;
create policy "log baca nota milik sendiri: baca" on public.baca_nota_log
  for select to authenticated using (umkm_id = (select auth.uid()));
create policy "log baca nota milik sendiri: tambah" on public.baca_nota_log
  for insert to authenticated with check (umkm_id = (select auth.uid()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('foto-nota', 'foto-nota', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "foto nota dikelola pemilik: lihat" on storage.objects
  for select to authenticated
  using (bucket_id = 'foto-nota' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "foto nota dikelola pemilik: unggah" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'foto-nota' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Produk yang pernah dititip tetap terbaca toko walau tidak tercantum di kontrak lama.
create policy "produk di pengantaran dibaca mitra" on public.produk
  for select to authenticated
  using (exists (
    select 1
      from public.surat_titip_item i
      join public.surat_titip s on s.id = i.surat_titip_id
     where i.produk_id = produk.id
       and privat.adalah_pihak_kemitraan(s.kemitraan_id)
  ));

-- ---------------------------------------------------------------------------
-- 9. Penilaian toko dan produk dari data nyata (publik, tanpa uang atau identitas)
-- Hanya kunjungan ke toko terdaftar yang dikonfirmasi toko lewat akun (bukan tautan,
-- bukan toko mandiri), dalam periode reputasi.
-- ---------------------------------------------------------------------------

create function public.penilaian_toko(p_ids uuid[])
returns table(
  id uuid, kunjungan integer, jumlah_umkm integer, persen_laku integer,
  persen_tepat integer, umkm_bertahan integer, cukup boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  with sah as (
    select n.id, n.status, n.jatuh_tempo, n.total_tagihan, n.versi_berlaku, k.toko_id, k.umkm_id
      from public.nota n
      join public.kemitraan k on k.id = n.kemitraan_id
     where k.toko_id = any (p_ids)
       and n.dikonfirmasi_pada >= now() - make_interval(days => privat.pengaturan_angka('reputasi_periode_hari', 90))
       and n.status in ('belum_dibayar', 'dibayar_menurut_toko', 'lunas', 'bermasalah')
       and exists (select 1 from public.nota_peristiwa e
                    where e.nota_id = n.id and e.jenis = 'dikonfirmasi'
                      and e.pelaku_id = k.toko_id and not e.via_tautan)
  ),
  laku as (
    select s.toko_id, count(distinct s.id)::integer as kunjungan, count(distinct s.umkm_id)::integer as umkm,
           sum(b.laku)::numeric as a, sum(b.sisa_awal)::numeric as z
      from sah s
      join public.nota_versi v on v.nota_id = s.id and v.versi = s.versi_berlaku
      join public.nota_baris b on b.nota_versi_id = v.id
     group by s.toko_id
  ),
  setor as (
    select s.toko_id,
           count(*) filter (where (p.bayar at time zone 'Asia/Jakarta')::date <= s.jatuh_tempo)::numeric as a,
           count(*)::numeric as z
      from sah s
      left join lateral (
        select min(p.ditandai_pada) as bayar from public.pembayaran p
         where p.nota_id = s.id and p.status = 'diterima') p on true
     where s.total_tagihan > 0 and s.jatuh_tempo is not null and s.status <> 'bermasalah'
       and (p.bayar is not null or (s.status = 'belum_dibayar' and s.jatuh_tempo < privat.hari_ini_wib()))
     group by s.toko_id
  ),
  bertahan as (
    select x.toko_id, count(*)::integer as j
      from (select s.toko_id, s.umkm_id from sah s group by s.toko_id, s.umkm_id having count(*) >= 3) x
     group by x.toko_id
  )
  select t.id,
         coalesce(l.kunjungan, 0),
         coalesce(l.umkm, 0),
         round(100 * l.a / nullif(l.z, 0))::integer,
         round(100 * st.a / nullif(st.z, 0))::integer,
         coalesce(b.j, 0),
         coalesce(l.kunjungan, 0) >= privat.pengaturan_angka('penilaian_minimal_kunjungan', 5)
           and coalesce(l.umkm, 0) >= privat.pengaturan_angka('penilaian_minimal_umkm', 3)
    from public.toko t
    left join laku l on l.toko_id = t.id
    left join setor st on st.toko_id = t.id
    left join bertahan b on b.toko_id = t.id
   where t.id = any (p_ids);
$$;

create function public.penilaian_produk(p_ids uuid[])
returns table(
  id uuid, kunjungan integer, jumlah_toko integer, persen_laku integer,
  laku_per_minggu numeric, toko_lanjut integer, persen_tepat_ambil integer, cukup boolean,
  per_jenis jsonb
)
language sql
stable
security definer
set search_path = ''
as $$
  with baris as (
    select b.produk_id, n.id as nota_id, k.toko_id, b.laku, b.sisa_awal,
           (n.dihitung_pada at time zone 'Asia/Jakarta')::date as tanggal, i.kedaluwarsa
      from public.nota n
      join public.kemitraan k on k.id = n.kemitraan_id
      join public.nota_versi v on v.nota_id = n.id and v.versi = n.versi_berlaku
      join public.nota_baris b on b.nota_versi_id = v.id
      join public.surat_titip_item i on i.id = b.surat_titip_item_id
     where b.produk_id = any (p_ids)
       and k.toko_id is not null
       and n.dikonfirmasi_pada >= now() - make_interval(days => privat.pengaturan_angka('reputasi_periode_hari', 90))
       and n.status in ('belum_dibayar', 'dibayar_menurut_toko', 'lunas', 'bermasalah')
       and exists (select 1 from public.nota_peristiwa e
                    where e.nota_id = n.id and e.jenis = 'dikonfirmasi'
                      and e.pelaku_id = k.toko_id and not e.via_tautan)
  ),
  per_nota as (
    select produk_id, nota_id, toko_id, min(tanggal) as tanggal, min(kedaluwarsa) as ambil
      from baris group by produk_id, nota_id, toko_id
  ),
  ringkas as (
    select produk_id, count(distinct nota_id)::integer as kunjungan, count(distinct toko_id)::integer as toko,
           sum(laku)::numeric as laku, sum(sisa_awal)::numeric as diantar, min(tanggal) as awal
      from baris group by produk_id
  ),
  lanjut as (
    select x.produk_id, count(*)::integer as j
      from (select produk_id, toko_id from per_nota group by produk_id, toko_id having count(*) >= 2) x
     group by x.produk_id
  ),
  tepat as (
    select produk_id, round(100.0 * count(*) filter (where tanggal <= ambil) / count(*))::integer as persen
      from per_nota group by produk_id
  ),
  -- % laku di toko sejenis: per jenis toko, hanya jenis dengan minimal 3 kunjungan.
  sejenis as (
    select x.produk_id, jsonb_object_agg(x.jenis, x.persen order by x.jenis) as per_jenis
      from (select b.produk_id, t.jenis::text as jenis,
                   round(100.0 * sum(b.laku) / nullif(sum(b.sisa_awal), 0))::integer as persen
              from baris b join public.toko t on t.id = b.toko_id
             group by b.produk_id, t.jenis
            having count(distinct b.nota_id) >= 3) x
     group by x.produk_id
  )
  select p.id,
         coalesce(r.kunjungan, 0),
         coalesce(r.toko, 0),
         round(100 * r.laku / nullif(r.diantar, 0))::integer,
         round(r.laku / greatest(r.toko, 1) / greatest((privat.hari_ini_wib() - r.awal) / 7.0, 1), 1),
         coalesce(l.j, 0),
         tp.persen,
         coalesce(r.kunjungan, 0) >= privat.pengaturan_angka('penilaian_minimal_kunjungan', 5),
         coalesce(sj.per_jenis, '{}'::jsonb)
    from public.produk p
    left join ringkas r on r.produk_id = p.id
    left join lanjut l on l.produk_id = p.id
    left join tepat tp on tp.produk_id = p.id
    left join sejenis sj on sj.produk_id = p.id
   where p.id = any (p_ids);
$$;

revoke all on function public.penilaian_toko(uuid[]), public.penilaian_produk(uuid[]) from public;
grant execute on function public.penilaian_toko(uuid[]), public.penilaian_produk(uuid[]) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 10. Label Sedang Merintis v2: semua UMKM baru mendapat label; hilang bila minimal dua dari
-- tiga batas terlampaui (usaha > 2 tahun, pendapatan 30 hari > batas, toko aktif >= 5) atau
-- setelah 90 hari. Fungsi menghitung jumlah syarat yang MASIH terpenuhi, sehingga logika lama
-- (layak bila >= label_syarat_minimal = 2) tetap dipakai.
-- ---------------------------------------------------------------------------

create or replace function privat.syarat_merintis(p_id uuid) returns integer
language sql stable set search_path = '' as $$
  select (u.lama_usaha is null
          or coalesce((select nilai from public.pengaturan where kunci = 'label_lama_usaha') ? u.lama_usaha::text, false))::int
    + ((select coalesce(sum(n.total_tagihan), 0)
          from public.nota n join public.kemitraan k on k.id = n.kemitraan_id
         where k.umkm_id = u.id and n.dikonfirmasi_pada is not null
           and n.dihitung_pada >= now() - interval '30 days')
        <= coalesce(privat.angka_pengaturan('label_omzet_maks'), 25000000))::int
    + ((select count(distinct coalesce(k.toko_id, m.diklaim_toko_id, k.toko_mandiri_id))
          from public.kemitraan k left join public.toko_mandiri m on m.id = k.toko_mandiri_id
         where k.umkm_id = u.id and k.status = 'aktif' and (
           exists (select 1 from public.surat_titip s where s.kemitraan_id = k.id
                    and s.diantar_pada >= now() - make_interval(days => privat.angka_pengaturan('toko_aktif_hari')))
           or exists (select 1 from public.nota n where n.kemitraan_id = k.id
                    and n.dihitung_pada >= now() - make_interval(days => privat.angka_pengaturan('toko_aktif_hari')))
         )) < privat.angka_pengaturan('label_toko_aktif_kurang_dari'))::int
  from public.umkm u where u.id = p_id;
$$;

-- ---------------------------------------------------------------------------
-- 11. Notifikasi: istilah v2 dan pengingat masa titip habis
-- ---------------------------------------------------------------------------

create function privat.teks_notifikasi_v2()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_n public.nota;
begin
  if new.jenis in ('nota_terbit', 'nota_dikonfirmasi', 'nota_disanggah', 'nota_direvisi')
     and new.tautan ~ '/nota/[0-9a-f-]{36}$' then
    select * into v_n from public.nota where id = substring(new.tautan from '([0-9a-f-]{36})$')::uuid;
  end if;
  case new.jenis
    when 'nota_terbit' then
      new.judul := 'Kunjungan perlu dikonfirmasi';
      new.isi := replace(new.isi, 'menghitung sisa titipan. Nota', 'mencatat kunjungan. Kunjungan');
    when 'nota_dikonfirmasi' then
      if v_n.id is not null then
        new.judul := 'Kunjungan ' || v_n.nomor || ' dikonfirmasi';
        if v_n.total_tagihan > 0 and v_n.jatuh_tempo is not null then
          new.isi := 'Hitungan sesuai: ' || privat.rupiah(v_n.total_tagihan) || ', masuk tagihan '
                     || privat.tanggal_pendek(v_n.jatuh_tempo) || '.';
        end if;
      end if;
    when 'nota_disanggah' then
      new.judul := replace(new.judul, 'Nota ', 'Kunjungan ');
    when 'nota_direvisi' then
      new.judul := replace(new.judul, 'Hitungan nota ', 'Kunjungan ');
    else
      null;
  end case;
  return new;
end;
$$;
revoke execute on function privat.teks_notifikasi_v2() from public, anon, authenticated;

create trigger notifikasi_teks_v2
  before insert on public.notifikasi
  for each row execute function privat.teks_notifikasi_v2();

-- Pengganti peringatan kedaluwarsa H-2: pengingat masa titip habis.
-- UMKM: H-1 dan hari H. Toko: hari H. Sekali per kemitraan dan tanggal ambil.
create or replace function privat.job_kedaluwarsa(p_hari_ini date default null)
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
    select k.id as kemitraan_id, k.umkm_id, k.toko_id,
           coalesce(t.nama, m.nama) as nama_toko, u.nama_usaha,
           i.kedaluwarsa as tanggal, (i.kedaluwarsa - v_hari_ini) as selisih,
           min(i.id::text)::uuid as kunci,
           string_agg(i.sisa || ' ' || p.nama, ', ' order by p.nama) as daftar
      from public.surat_titip_item i
      join public.produk p on p.id = i.produk_id
      join public.surat_titip s on s.id = i.surat_titip_id
      join public.kemitraan k on k.id = s.kemitraan_id
      join public.umkm u on u.id = k.umkm_id
      left join public.toko t on t.id = k.toko_id
      left join public.toko_mandiri m on m.id = k.toko_mandiri_id
     where i.sisa > 0 and k.status = 'aktif'
       and i.kedaluwarsa between v_hari_ini and v_hari_ini + 1
     group by k.id, k.umkm_id, k.toko_id, t.nama, m.nama, u.nama_usaha, i.kedaluwarsa
  loop
    insert into privat.pengingat_terkirim (jenis, kunci, ke)
    values ('kedaluwarsa', r.kunci, r.selisih)
    on conflict do nothing;
    if not found then
      continue;
    end if;
    if r.selisih = 1 then
      perform privat.kirim_notifikasi(
        r.umkm_id, 'masa_titip_habis', 'Besok ambil sisa di ' || r.nama_toko,
        'Masa titip ' || r.daftar || ' habis ' || privat.tanggal_pendek(r.tanggal) || '.',
        '/umkm/kunjungan/' || r.kemitraan_id);
    else
      perform privat.kirim_notifikasi(
        r.umkm_id, 'masa_titip_habis', 'Hari ini ambil sisa di ' || r.nama_toko,
        'Masa titip habis hari ini. Catat yang kembali, lalu isi ulang.',
        '/umkm/kunjungan/' || r.kemitraan_id);
      perform privat.kirim_notifikasi(
        r.toko_id, 'masa_titip_habis', r.nama_usaha || ' mengambil sisa hari ini',
        'Masa titip ' || r.daftar || ' habis hari ini.', '/toko');
    end if;
    v_jumlah := v_jumlah + 1;
  end loop;
  return v_jumlah;
end;
$$;
revoke execute on function privat.job_kedaluwarsa(date) from public, anon, authenticated;

-- Chat di dalam aplikasi dihapus (diganti tombol WhatsApp). Data lama tetap tersimpan.
drop trigger if exists pesan_notifikasi on public.pesan;
revoke insert on public.pesan from authenticated;

-- ---------------------------------------------------------------------------
-- 12. Hak menjalankan RPC baru
-- ---------------------------------------------------------------------------

revoke execute on function
  public.kirim_titipan(uuid, jsonb, double precision, double precision, numeric, text, uuid, integer, text, integer),
  public.antar_toko_mandiri(uuid, jsonb, double precision, double precision, numeric, text, uuid),
  public.tambah_toko_mandiri(text, text, text, text, double precision, double precision, text, integer),
  public.terima_titipan(uuid),
  public.tolak_titipan(uuid, text),
  public.catat_kunjungan(uuid, jsonb, jsonb, double precision, double precision, numeric, text, uuid, text),
  public.revisi_kunjungan(uuid, integer, jsonb, text),
  public.bayar_tagihan(uuid, public.metode_bayar, text, text),
  public.terima_tagihan(uuid, public.metode_bayar),
  public.tolak_bayar_tagihan(uuid, text)
  from public, anon;
grant execute on function
  public.kirim_titipan(uuid, jsonb, double precision, double precision, numeric, text, uuid, integer, text, integer),
  public.antar_toko_mandiri(uuid, jsonb, double precision, double precision, numeric, text, uuid),
  public.tambah_toko_mandiri(text, text, text, text, double precision, double precision, text, integer),
  public.terima_titipan(uuid),
  public.tolak_titipan(uuid, text),
  public.catat_kunjungan(uuid, jsonb, jsonb, double precision, double precision, numeric, text, uuid, text),
  public.revisi_kunjungan(uuid, integer, jsonb, text),
  public.bayar_tagihan(uuid, public.metode_bayar, text, text),
  public.terima_tagihan(uuid, public.metode_bayar),
  public.tolak_bayar_tagihan(uuid, text)
  to authenticated;


-- Nomor WhatsApp untuk tombol "Chat WhatsApp" (khusus pengguna yang sudah login).
-- Hanya akun UMKM atau toko yang sudah mengisi profil; profil lain tidak dibuka.
create function public.nomor_wa(p_pengguna uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.no_wa
    from public.profiles p
   where p.id = p_pengguna
     and (select auth.uid()) is not null
     and (exists (select 1 from public.toko t where t.id = p.id)
          or exists (select 1 from public.umkm u where u.id = p.id));
$$;
revoke all on function public.nomor_wa(uuid) from public, anon;
grant execute on function public.nomor_wa(uuid) to authenticated;

-- Label untuk UMKM yang sudah ada dihitung ulang dengan aturan baru.
select public.rawat_label_merintis();
