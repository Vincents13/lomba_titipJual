-- Konfirmasi, sanggah, dan revisi nota.
--
-- Keputusan pemilik (PRD, "Konfirmasi dan lunasi"):
--   * Hitung sisa menerbitkan nota menunggu konfirmasi. Toko mengonfirmasi (→ belum dibayar)
--     atau memilih "Ada yang tidak sesuai" dengan alasan (→ disanggah).
--   * Selisih diselesaikan dengan revisi oleh UMKM lalu konfirmasi ulang toko. Nomor nota tetap,
--     setiap revisi menjadi versi baru dengan alasan dan pelakunya. Tagihan dan pengurangan stok
--     versi lama tidak terhitung dua kali: stok hanya berubah sekali, saat konfirmasi, mengikuti
--     versi yang berlaku (keputusan 10 Des).
--   * 10 Des: jatuh tempo dihitung dari tanggal nota terbit, tidak bergeser saat revisi, dan tidak
--     lebih awal dari tanggal dikonfirmasi.
--   * 11 Des: nota Rp0 yang dikonfirmasi langsung lunas.
--
-- Pembagian hitungan dipindah ke privat.bagi_hitungan agar hitung sisa dan revisi memakai rumus
-- yang sama. Inti konfirmasi dan sanggah dipisah dari pemeriksaan pemanggil agar dapat dipakai
-- ulang alur tautan WA tanpa login (pelaku kosong, via_tautan = true).

-- ---------------------------------------------------------------------------
-- Pembagian hitungan (dipakai hitung sisa dan revisi)
-- p_item dan p_sisa_awal sejajar: item pengantaran yang dihitung beserta sisa awalnya.
-- ---------------------------------------------------------------------------

-- Memeriksa isian per produk terhadap daftar item. Galat sama dengan hitung sisa P3b.
create function privat.periksa_isian_hitung(p_item uuid[], p_sisa_awal integer[], p_input jsonb)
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

  -- Keputusan 11 Des: setiap produk yang punya barang wajib diisi.
  select string_agg(p.nama, ', ' order by p.nama) into v_kendala
    from (select distinct i.produk_id
            from unnest(p_item, p_sisa_awal) as t(item_id, sisa_awal)
            join public.surat_titip_item i on i.id = t.item_id
           where t.sisa_awal > 0) s
    join public.produk p on p.id = s.produk_id
   where not exists (
     select 1 from jsonb_to_recordset(p_input) as x(produk_id uuid) where x.produk_id = s.produk_id);
  if v_kendala is not null then
    raise exception '% masih ada di rak. Isi juga hitungannya.', v_kendala using errcode = '22023';
  end if;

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

-- Menulis nota_input dan nota_baris untuk satu versi nota, lalu mengembalikan total tagihan.
-- Pembagian sama dengan apps/web/lib/nota/bagi-pengantaran.ts. Urutan item: diantar_pada lalu id.
create function privat.bagi_hitungan(
  p_nota_versi_id uuid,
  p_item uuid[],
  p_sisa_awal integer[],
  p_input jsonb
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total bigint;
begin
  perform privat.periksa_isian_hitung(p_item, p_sisa_awal, p_input);

  insert into public.nota_input (nota_versi_id, produk_id, sisa_akhir, retur, ditarik)
  select p_nota_versi_id, x.produk_id, x.sisa_akhir::integer, x.retur::integer, x.ditarik::integer
    from jsonb_to_recordset(p_input) as x(produk_id uuid, sisa_akhir numeric, retur numeric, ditarik numeric);

  insert into public.nota_baris (
    nota_versi_id, surat_titip_item_id, produk_id, sisa_awal, retur, ditarik, laku, sisa_akhir,
    harga_jual, harga_setor
  )
  with rak as (
    select i.id, i.produk_id, t.sisa_awal as sisa, i.harga_jual, i.harga_setor, s.diantar_pada,
           x.sisa_akhir::integer as isi_sisa, x.retur::integer as isi_retur, x.ditarik::integer as isi_ditarik
      from unnest(p_item, p_sisa_awal) as t(item_id, sisa_awal)
      join public.surat_titip_item i on i.id = t.item_id
      join public.surat_titip s on s.id = i.surat_titip_id
      join jsonb_to_recordset(p_input) as x(produk_id uuid, sisa_akhir numeric, retur numeric, ditarik numeric)
        on x.produk_id = i.produk_id
     where t.sisa_awal > 0
  ),
  -- 1. Sisa akhir dari pengantaran TERBARU: tiap item mengambil sisa akhir yang belum
  --    terpakai oleh item yang lebih baru, paling banyak sebesar sisa awalnya.
  langkah_sisa as (
    select r.*,
           greatest(0, least(r.sisa, r.isi_sisa - (sum(r.sisa) over terbaru - r.sisa))) as bagian_sisa
      from rak r
    window terbaru as (partition by r.produk_id order by r.diantar_pada desc, r.id desc
                       rows between unbounded preceding and current row)
  ),
  -- 2. Yang keluar dari rak, dari pengantaran TERTUA: retur dulu ...
  langkah_retur as (
    select l.*, l.sisa - l.bagian_sisa as keluar,
           greatest(0, least(l.sisa - l.bagian_sisa,
                             l.isi_retur - (sum(l.sisa - l.bagian_sisa) over tertua - (l.sisa - l.bagian_sisa))))
             as bagian_retur
      from langkah_sisa l
    window tertua as (partition by l.produk_id order by l.diantar_pada, l.id
                      rows between unbounded preceding and current row)
  ),
  -- ... lalu ditarik dari sisa kapasitas tiap item; sisanya laku.
  langkah_ditarik as (
    select l.*,
           greatest(0, least(l.keluar - l.bagian_retur,
                             l.isi_ditarik - (sum(l.keluar - l.bagian_retur) over tertua - (l.keluar - l.bagian_retur))))
             as bagian_ditarik
      from langkah_retur l
    window tertua as (partition by l.produk_id order by l.diantar_pada, l.id
                      rows between unbounded preceding and current row)
  )
  select p_nota_versi_id, d.id, d.produk_id, d.sisa, d.bagian_retur, d.bagian_ditarik,
         d.keluar - d.bagian_retur - d.bagian_ditarik, d.bagian_sisa, d.harga_jual, d.harga_setor
    from langkah_ditarik d;

  select coalesce(sum(b.subtotal), 0) into v_total
    from public.nota_baris b where b.nota_versi_id = p_nota_versi_id;
  return v_total;
end;
$$;

-- ---------------------------------------------------------------------------
-- Jatuh tempo. Sama dengan apps/web/lib/nota/jatuh-tempo.ts (hitungJatuhTempo).
-- ---------------------------------------------------------------------------

create function privat.hitung_jatuh_tempo(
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
begin
  case p_kontrak.jenis_jatuh_tempo
    when 'saat_kunjungan' then
      v_hasil := p_tanggal_terbit;
    when 'h_plus' then
      v_hasil := p_tanggal_terbit + p_kontrak.jatuh_tempo_hari;
    when 'tanggal_tetap' then
      -- Kemunculan pertama tanggal itu pada atau setelah tanggal terbit (tanggal 1–28 selalu ada).
      if extract(day from p_tanggal_terbit) <= p_kontrak.jatuh_tempo_tanggal then
        v_hasil := v_awal_bulan + (p_kontrak.jatuh_tempo_tanggal - 1);
      else
        v_hasil := (v_awal_bulan + interval '1 month')::date + (p_kontrak.jatuh_tempo_tanggal - 1);
      end if;
  end case;
  if v_hasil is null then
    raise exception 'Aturan jatuh tempo kontrak tidak lengkap.' using errcode = '22023';
  end if;
  -- Tidak lebih awal dari tanggal dikonfirmasi (greatest mengabaikan nilai kosong).
  return greatest(v_hasil, p_tanggal_dikonfirmasi);
end;
$$;

-- ---------------------------------------------------------------------------
-- Pembantu bersama: kunci nota untuk ditanggapi toko, pastikan statusnya dan versinya.
-- Urutan kunci sama dengan hitung sisa: kemitraan dulu, lalu nota, lalu item.
-- ---------------------------------------------------------------------------

create function privat.nota_untuk_ditanggapi(p_nota_id uuid, p_versi integer)
returns public.nota
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.nota;
begin
  perform 1 from public.kemitraan k
    where k.id = (select n.kemitraan_id from public.nota n where n.id = p_nota_id)
    for update;
  select * into v from public.nota where id = p_nota_id for update;
  if not found then
    raise exception 'Nota tidak ditemukan.' using errcode = '42501';
  end if;
  if v.status = 'disanggah' then
    raise exception 'Nota ini sedang disanggah dan menunggu revisi UMKM.' using errcode = 'P0001';
  end if;
  if v.status <> 'menunggu_konfirmasi' then
    raise exception 'Nota ini sudah dikonfirmasi.' using errcode = 'P0001';
  end if;
  if p_versi is distinct from v.versi_berlaku then
    raise exception 'Nota ini baru saja direvisi. Periksa hitungan terbaru.' using errcode = 'P0001';
  end if;
  return v;
end;
$$;

-- Nama toko (terdaftar atau mandiri) dan UMKM untuk isi notifikasi.
create function privat.nama_pihak_nota(p_kemitraan_id uuid, out p_nama_toko text, out p_nama_umkm text)
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(t.nama, m.nama), u.nama_usaha
    from public.kemitraan k
    join public.umkm u on u.id = k.umkm_id
    left join public.toko t on t.id = k.toko_id
    left join public.toko_mandiri m on m.id = k.toko_mandiri_id
   where k.id = p_kemitraan_id;
$$;

-- ---------------------------------------------------------------------------
-- Inti konfirmasi (dipakai toko berakun dan, nanti, tautan WA)
-- ---------------------------------------------------------------------------

create function privat.konfirmasi_nota_inti(
  p_nota_id uuid,
  p_versi integer,
  p_pelaku uuid,
  p_via_tautan boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.nota := privat.nota_untuk_ditanggapi(p_nota_id, p_versi);
  v_m public.kemitraan;
  v_kontrak public.kontrak;
  v_versi_id uuid;
  v_jatuh_tempo date;
  v_lunas boolean := v.total_tagihan = 0;
  v_nama record;
begin
  select * into v_m from public.kemitraan where id = v.kemitraan_id;
  select * into v_kontrak from public.kontrak where id = v.kontrak_id;
  select id into v_versi_id from public.nota_versi where nota_id = v.id and versi = v.versi_berlaku;

  -- Stok: sisa item = sisa akhir versi yang berlaku. Hanya item yang ada di versi itu.
  perform 1 from public.surat_titip_item i
    where i.id in (select b.surat_titip_item_id from public.nota_baris b where b.nota_versi_id = v_versi_id)
    for update;
  if exists (
    select 1 from public.nota_baris b
      join public.surat_titip_item i on i.id = b.surat_titip_item_id
     where b.nota_versi_id = v_versi_id and i.sisa <> b.sisa_awal
  ) then
    raise exception 'Stok di rak berubah sejak hitungan ini dibuat. Minta UMKM menghitung ulang.'
      using errcode = 'P0001';
  end if;
  update public.surat_titip_item i
     set sisa = b.sisa_akhir
    from public.nota_baris b
   where b.nota_versi_id = v_versi_id and i.id = b.surat_titip_item_id;

  -- Jatuh tempo dari tanggal terbit (WIB), tidak lebih awal dari hari konfirmasi.
  v_jatuh_tempo := privat.hitung_jatuh_tempo(
    v_kontrak, (v.dihitung_pada at time zone 'Asia/Jakarta')::date, privat.hari_ini_wib());

  update public.nota
     set status = case when v_lunas then 'lunas' else 'belum_dibayar' end::public.status_nota,
         dikonfirmasi_pada = now(),
         jatuh_tempo = v_jatuh_tempo,
         lunas_pada = case when v_lunas then now() end
   where id = v.id;

  insert into public.nota_peristiwa (nota_id, jenis, versi, pelaku_id, via_tautan, alasan)
  values (v.id, 'dikonfirmasi', v.versi_berlaku, p_pelaku, p_via_tautan,
          case when v_lunas then 'Total Rp0, nota langsung lunas.' end);

  -- Tautan WA berlaku sampai nota lunas.
  if v_lunas then
    update public.nota_tautan set dicabut_pada = now() where nota_id = v.id and dicabut_pada is null;
  end if;

  select * into v_nama from privat.nama_pihak_nota(v.kemitraan_id);
  perform privat.kirim_notifikasi(
    v_m.umkm_id, 'nota_dikonfirmasi', 'Nota ' || v.nomor || ' dikonfirmasi',
    case when v_lunas
      then v_nama.p_nama_toko || ' mengonfirmasi hitungan. Tidak ada barang laku, nota langsung lunas.'
      else v_nama.p_nama_toko || ' mengonfirmasi hitungan: ' || privat.rupiah(v.total_tagihan) ||
           ', jatuh tempo ' || privat.tanggal_pendek(v_jatuh_tempo) || '.'
    end,
    '/umkm/nota/' || v.id);
end;
$$;

create function privat.sanggah_nota_inti(
  p_nota_id uuid,
  p_versi integer,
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
  v public.nota := privat.nota_untuk_ditanggapi(p_nota_id, p_versi);
  v_alasan text := nullif(trim(p_alasan), '');
  v_nama record;
begin
  if v_alasan is null or char_length(v_alasan) > 500 then
    raise exception 'Tulis alasan ketidaksesuaian, paling panjang 500 huruf.' using errcode = '22023';
  end if;

  update public.nota set status = 'disanggah' where id = v.id;

  insert into public.nota_peristiwa (nota_id, jenis, versi, pelaku_id, via_tautan, alasan)
  values (v.id, 'disanggah', v.versi_berlaku, p_pelaku, p_via_tautan, v_alasan);

  select * into v_nama from privat.nama_pihak_nota(v.kemitraan_id);
  perform privat.kirim_notifikasi(
    (select k.umkm_id from public.kemitraan k where k.id = v.kemitraan_id),
    'nota_disanggah', 'Nota ' || v.nomor || ' disanggah',
    left(v_nama.p_nama_toko || ' menyanggah hitungan: ' || v_alasan, 500),
    '/umkm/nota/' || v.id);
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC toko berakun: konfirmasi dan sanggah
-- ---------------------------------------------------------------------------

-- Memastikan pemanggil adalah toko pada kemitraan nota. Pihak lain tidak diberi tahu nota itu ada.
create function privat.pastikan_toko_nota(p_nota_id uuid, p_tindakan text)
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
  if v_saya is distinct from v_toko then
    raise exception 'Hanya toko pada nota ini yang dapat %.', p_tindakan using errcode = '42501';
  end if;
end;
$$;

create function public.konfirmasi_nota(p_nota_id uuid, p_versi integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform privat.pastikan_toko_nota(p_nota_id, 'mengonfirmasi hitungan');
  perform privat.konfirmasi_nota_inti(p_nota_id, p_versi, (select auth.uid()), false);
end;
$$;

create function public.sanggah_nota(p_nota_id uuid, p_versi integer, p_alasan text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform privat.pastikan_toko_nota(p_nota_id, 'menyanggah hitungan');
  perform privat.sanggah_nota_inti(p_nota_id, p_versi, p_alasan, (select auth.uid()), false);
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC UMKM: revisi hitungan. Item yang dibagi = item pada versi 1 nota ini, sehingga
-- pengantaran sesudah hitung sisa tidak ikut. Nomor nota tetap; stok tidak berubah.
-- ---------------------------------------------------------------------------

create function public.revisi_hitung_sisa(
  p_nota_id uuid,
  p_versi integer,
  p_input jsonb,
  p_alasan text
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
  v public.nota;
  v_m public.kemitraan;
  v_alasan text := nullif(trim(p_alasan), '');
  v_item uuid[];
  v_sisa_awal integer[];
  v_versi integer;
  v_versi_id uuid;
  v_total bigint;
  v_nama record;
begin
  select k.* into v_m
    from public.nota n join public.kemitraan k on k.id = n.kemitraan_id
   where n.id = p_nota_id;
  if v_saya is null or not found
     or (v_saya is distinct from v_m.umkm_id and v_saya is distinct from v_m.toko_id) then
    raise exception 'Nota tidak ditemukan.' using errcode = '42501';
  end if;
  if v_saya is distinct from v_m.umkm_id then
    raise exception 'Hanya UMKM pada nota ini yang dapat merevisi hitungan.' using errcode = '42501';
  end if;

  -- Kunci kemitraan lalu nota (urutan sama dengan konfirmasi).
  perform 1 from public.kemitraan where id = v_m.id for update;
  select * into v from public.nota where id = p_nota_id for update;
  if v.status not in ('menunggu_konfirmasi', 'disanggah') then
    raise exception 'Nota yang sudah dikonfirmasi tidak bisa direvisi.' using errcode = 'P0001';
  end if;
  if p_versi is distinct from v.versi_berlaku then
    raise exception 'Nota ini baru saja direvisi. Periksa hitungan terbaru.' using errcode = 'P0001';
  end if;
  if v_alasan is null or char_length(v_alasan) > 500 then
    raise exception 'Tulis alasan revisi, paling panjang 500 huruf.' using errcode = '22023';
  end if;

  select array_agg(b.surat_titip_item_id order by b.surat_titip_item_id),
         array_agg(b.sisa_awal order by b.surat_titip_item_id)
    into v_item, v_sisa_awal
    from public.nota_baris b
    join public.nota_versi nv on nv.id = b.nota_versi_id
   where nv.nota_id = v.id and nv.versi = 1;

  v_versi := v.versi_berlaku + 1;
  insert into public.nota_versi (nota_id, versi, total_tagihan, alasan_revisi, dibuat_oleh)
  values (v.id, v_versi, 0, v_alasan, v_saya)
  returning id into v_versi_id;

  v_total := privat.bagi_hitungan(v_versi_id, v_item, v_sisa_awal, p_input);

  update public.nota_versi set total_tagihan = v_total where id = v_versi_id;
  update public.nota
     set versi_berlaku = v_versi, total_tagihan = v_total, status = 'menunggu_konfirmasi'
   where id = v.id;

  insert into public.nota_peristiwa (nota_id, jenis, versi, pelaku_id, alasan)
  values (v.id, 'direvisi', v_versi, v_saya, v_alasan);

  select * into v_nama from privat.nama_pihak_nota(v.kemitraan_id);
  perform privat.kirim_notifikasi(
    v_m.toko_id, 'nota_direvisi', 'Hitungan nota ' || v.nomor || ' direvisi',
    v_nama.p_nama_umkm || ' merevisi hitungan: ' || privat.rupiah(v_total) ||
      '. Periksa lalu konfirmasi hitungan terbaru.',
    '/toko/nota/' || v.id);

  return v_versi;
end;
$$;

-- ---------------------------------------------------------------------------
-- Hitung sisa (P3b) memakai pembagian bersama. Tanda tangan dan perilaku tetap.
-- ---------------------------------------------------------------------------

create or replace function public.hitung_sisa(
  p_kemitraan_id uuid,
  p_input jsonb,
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
  v_kontrak public.kontrak;
  v_lama public.nota;
  v_pin extensions.geography;
  v_lokasi extensions.geography;
  v_catatan text := nullif(trim(p_catatan), '');
  v_nota_id uuid;
  v_nomor text;
  v_versi_id uuid;
  v_total bigint;
  v_kendala text;
  v_item uuid[];
  v_sisa_awal integer[];
begin
  if v_saya is null or (select privat.peran_saya()) is distinct from 'umkm' then
    raise exception 'Hanya akun UMKM yang dapat menghitung sisa.' using errcode = '42501';
  end if;
  if p_id_permintaan is null then
    raise exception 'Permintaan tidak memiliki kode unik. Muat ulang halaman.' using errcode = '22023';
  end if;

  -- Pengiriman ulang: kembalikan nota lama tanpa membuat baris baru. Diperiksa sebelum
  -- larangan nota terbuka, karena nota lama itu sendiri masih menunggu konfirmasi.
  select * into v_lama from public.nota where id_permintaan = p_id_permintaan;
  if found then
    if v_lama.dibuat_oleh = v_saya and v_lama.kemitraan_id = p_kemitraan_id then
      return v_lama.id;
    end if;
    raise exception 'Kode permintaan sudah dipakai. Muat ulang halaman.' using errcode = '23505';
  end if;

  -- FOR UPDATE: dua hitung sisa pada kemitraan yang sama tidak boleh berjalan bersamaan.
  select * into v_m from public.kemitraan where id = p_kemitraan_id for update;
  if not found or (v_m.umkm_id is distinct from v_saya and v_m.toko_id is distinct from v_saya) then
    raise exception 'Kemitraan tidak ditemukan.' using errcode = '42501';
  end if;
  if v_m.umkm_id is distinct from v_saya then
    raise exception 'Hanya UMKM pada kemitraan ini yang dapat menghitung sisa.' using errcode = '42501';
  end if;
  if v_m.status <> 'aktif' then
    raise exception 'Hitung sisa hanya bisa dilakukan untuk kemitraan yang aktif.' using errcode = 'P0001';
  end if;

  perform privat.pastikan_tidak_ada_nota_terbuka(v_m.id);

  select * into v_kontrak from public.kontrak_berlaku(v_m.id, now());
  if not found then
    raise exception 'Belum ada kesepakatan harga yang berlaku untuk kemitraan ini.' using errcode = 'P0001';
  end if;

  -- Barang di rak: item pengantaran dengan sisa > 0 (sisa terkonfirmasi terakhir).
  perform 1
     from public.surat_titip_item i
     join public.surat_titip s on s.id = i.surat_titip_id
    where s.kemitraan_id = v_m.id and i.sisa > 0
      for update of i;
  if not found then
    raise exception 'Belum ada barang di rak toko ini untuk dihitung.' using errcode = 'P0001';
  end if;

  select array_agg(i.id order by i.id), array_agg(i.sisa order by i.id)
    into v_item, v_sisa_awal
    from public.surat_titip_item i
    join public.surat_titip s on s.id = i.surat_titip_id
   where s.kemitraan_id = v_m.id and i.sisa > 0;

  perform privat.periksa_isian_hitung(v_item, v_sisa_awal, p_input);

  if v_catatan is not null and char_length(v_catatan) > 500 then
    raise exception 'Catatan paling panjang 500 huruf.' using errcode = '22023';
  end if;

  -- Lokasi kunjungan (sama dengan surat titip).
  v_lokasi := privat.titik_dari(p_lat, p_lng);
  if p_akurasi is not null and (p_akurasi < 0 or p_akurasi > 1000000) then
    raise exception 'Akurasi lokasi tidak valid.' using errcode = '22023';
  end if;
  select coalesce(t.lokasi, tm.lokasi) into v_pin
    from public.kemitraan k
    left join public.toko t on t.id = k.toko_id
    left join public.toko_mandiri tm on tm.id = k.toko_mandiri_id
   where k.id = v_m.id;

  v_nomor := privat.nomor_nota_berikutnya();
  begin
    insert into public.nota (
      nomor, kemitraan_id, kontrak_id, status, versi_berlaku, total_tagihan, dihitung_pada,
      lokasi, akurasi_m, status_lokasi, catatan, dibuat_oleh, id_permintaan
    )
    values (
      v_nomor, v_m.id, v_kontrak.id, 'menunggu_konfirmasi', 1, 0, now(),
      v_lokasi, case when v_lokasi is not null then round(p_akurasi, 1) end,
      privat.status_lokasi_kunjungan(v_lokasi, case when v_lokasi is not null then p_akurasi end, v_pin),
      v_catatan, v_saya, p_id_permintaan
    )
    returning id into v_nota_id;
  exception when unique_violation then
    get stacked diagnostics v_kendala = constraint_name;
    if v_kendala <> 'nota_id_permintaan_key' then
      raise;
    end if;
    select * into v_lama from public.nota where id_permintaan = p_id_permintaan;
    if v_lama.dibuat_oleh = v_saya and v_lama.kemitraan_id = p_kemitraan_id then
      return v_lama.id;
    end if;
    raise exception 'Kode permintaan sudah dipakai. Muat ulang halaman.' using errcode = '23505';
  end;

  insert into public.nota_versi (nota_id, versi, total_tagihan, dibuat_oleh)
  values (v_nota_id, 1, 0, v_saya)
  returning id into v_versi_id;

  v_total := privat.bagi_hitungan(v_versi_id, v_item, v_sisa_awal, p_input);

  update public.nota_versi set total_tagihan = v_total where id = v_versi_id;
  update public.nota set total_tagihan = v_total where id = v_nota_id;

  insert into public.nota_peristiwa (nota_id, jenis, versi, pelaku_id)
  values (v_nota_id, 'terbit', 1, v_saya);

  -- Toko mandiri tidak punya akun (toko_id kosong), sehingga dilewati kirim_notifikasi.
  perform privat.kirim_notifikasi(
    v_m.toko_id, 'nota_terbit', 'Hitungan perlu dikonfirmasi',
    (select u.nama_usaha from public.umkm u where u.id = v_m.umkm_id) || ' menghitung sisa titipan. Nota ' ||
      v_nomor || ': ' || privat.rupiah(v_total) || '. Periksa lalu konfirmasi hitungannya.',
    '/toko/nota/' || v_nota_id);

  return v_nota_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Hak menjalankan
-- ---------------------------------------------------------------------------

revoke execute on function
  privat.periksa_isian_hitung(uuid[], integer[], jsonb),
  privat.bagi_hitungan(uuid, uuid[], integer[], jsonb),
  privat.hitung_jatuh_tempo(public.kontrak, date, date),
  privat.nota_untuk_ditanggapi(uuid, integer),
  privat.nama_pihak_nota(uuid),
  privat.konfirmasi_nota_inti(uuid, integer, uuid, boolean),
  privat.sanggah_nota_inti(uuid, integer, text, uuid, boolean),
  privat.pastikan_toko_nota(uuid, text)
  from public, anon, authenticated;

revoke execute on function
  public.konfirmasi_nota(uuid, integer),
  public.sanggah_nota(uuid, integer, text),
  public.revisi_hitung_sisa(uuid, integer, jsonb, text)
  from public, anon;
grant execute on function
  public.konfirmasi_nota(uuid, integer),
  public.sanggah_nota(uuid, integer, text),
  public.revisi_hitung_sisa(uuid, integer, jsonb, text)
  to authenticated;
