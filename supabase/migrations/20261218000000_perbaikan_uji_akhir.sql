-- Perbaikan hasil uji akhir 18 Des 2026.
--
-- 1. Persen laku = laku ÷ barang yang selesai dihitung (laku + dibawa pulang + dibuang data lama).
--    Sejak kunjungan sebagian (16 Des), barang yang masih di rak muncul lagi sebagai sisa_awal di
--    kunjungan berikutnya. Bila pembaginya sisa_awal, barang itu terhitung dua kali dan persen laku
--    turun. Contoh: 31 Keripik, kunjungan 1 laku 19 (12 masih di rak), kunjungan 2 laku 10, dibawa
--    pulang 2 → 29 dari 31 = 94%, bukan 29 dari 43 = 67%. Rumus ini sama dengan reputasi_ringkas
--    dan apps/web/lib/laporan/akuntansi.ts (selesaiDihitung).
-- 2. Batas pendapatan 30 hari untuk label Sedang Merintis (label_omzet_maks) dapat diubah admin.
--    Pengaturan rentang omzet lama (label_rentang_omzet) tidak dipakai rumus label v2.

create or replace function public.penilaian_toko(p_ids uuid[])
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
           sum(b.laku)::numeric as a, sum(b.laku + b.retur + b.ditarik)::numeric as z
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

create or replace function public.penilaian_produk(p_ids uuid[])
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
    select b.produk_id, n.id as nota_id, k.toko_id, b.laku, b.laku + b.retur + b.ditarik as selesai,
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
           sum(laku)::numeric as laku, sum(selesai)::numeric as selesai, min(tanggal) as awal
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
                   round(100.0 * sum(b.laku) / nullif(sum(b.selesai), 0))::integer as persen
              from baris b join public.toko t on t.id = b.toko_id
             group by b.produk_id, t.jenis
            having count(distinct b.nota_id) >= 3) x
     group by x.produk_id
  )
  select p.id,
         coalesce(r.kunjungan, 0),
         coalesce(r.toko, 0),
         round(100 * r.laku / nullif(r.selesai, 0))::integer,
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

create or replace function public.ubah_pengaturan(p_kunci text, p_nilai jsonb)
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
      ('jatuh_tempo_pengingat_hari', 0, 14), ('kedaluwarsa_peringatan_hari', 0, 30),
      ('label_omzet_maks', 1000000, 1000000000)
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

update public.pengaturan
   set keterangan = 'Syarat label: lama usaha yang memenuhi. Hanya berlaku untuk akun lama yang mengisi lama usaha saat daftar; UMKM baru (lama usaha kosong) dianggap memenuhi.'
 where kunci = 'label_lama_usaha';
