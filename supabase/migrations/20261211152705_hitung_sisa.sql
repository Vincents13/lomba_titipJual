-- Hitung sisa: UMKM menghitung barang di rak satu toko lalu menerbitkan satu nota.
--
-- Keputusan pemilik (PRD, "Antar dan hitung"):
--   * Satu hitung sisa menerbitkan satu nota untuk semua barang di toko itu sejak hitungan
--     terakhir. Isian per produk: sisa akhir, retur, ditarik. Sistem membaginya ke item
--     pengantaran: sisa akhir dari pengantaran TERBARU; yang keluar dari rak dari pengantaran
--     TERTUA dengan urutan retur, ditarik, lalu laku. Tagihan memakai harga terkunci tiap item.
--   * 10 Des: nomor nota global NT-0001 …; hitung sisa ditolak selama nota sebelumnya masih
--     menunggu konfirmasi atau disanggah; surat_titip_item.sisa baru diperbarui saat nota
--     dikonfirmasi (P4), bukan di sini; jatuh tempo diisi saat konfirmasi.
--   * 11 Des: semua produk yang masih punya barang di rak wajib diisi, produk tanpa barang
--     tidak boleh diisi; nota tetap terbit walau total Rp0.
--
-- Pembagian di sini sama dengan apps/web/lib/nota/bagi-pengantaran.ts (dipakai pratinjau form).

-- Catatan kunjungan dari UMKM (opsional), misalnya kondisi rak.
alter table public.nota
  add column catatan text check (char_length(catatan) <= 500);

create function public.hitung_sisa(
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
  v_jumlah integer;
  v_unik integer;
  v_kosong integer;
  v_salah integer;
  v_r record;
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

  -- Barang di rak: item pengantaran dengan sisa > 0 (sisa terkonfirmasi terakhir). -----------
  perform 1
     from public.surat_titip_item i
     join public.surat_titip s on s.id = i.surat_titip_id
    where s.kemitraan_id = v_m.id and i.sisa > 0
      for update of i;
  if not found then
    raise exception 'Belum ada barang di rak toko ini untuk dihitung.' using errcode = 'P0001';
  end if;

  -- Isian per produk ------------------------------------------------------------------------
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

  -- Produk yang diisi tetapi tidak punya barang di rak toko ini.
  if exists (
    select 1
      from jsonb_to_recordset(p_input) as x(produk_id uuid)
     where not exists (
       select 1 from public.surat_titip_item i
         join public.surat_titip s on s.id = i.surat_titip_id
        where s.kemitraan_id = v_m.id and i.sisa > 0 and i.produk_id = x.produk_id)
  ) then
    raise exception 'Ada produk yang tidak punya barang di rak toko ini.' using errcode = '22023';
  end if;

  -- Keputusan 11 Des: setiap produk yang masih punya barang di rak wajib diisi.
  select string_agg(p.nama, ', ' order by p.nama) into v_kendala
    from (select distinct i.produk_id
            from public.surat_titip_item i
            join public.surat_titip s on s.id = i.surat_titip_id
           where s.kemitraan_id = v_m.id and i.sisa > 0) r
    join public.produk p on p.id = r.produk_id
   where not exists (
     select 1 from jsonb_to_recordset(p_input) as x(produk_id uuid) where x.produk_id = r.produk_id);
  if v_kendala is not null then
    raise exception '% masih ada di rak. Isi juga hitungannya.', v_kendala using errcode = '22023';
  end if;

  -- Per produk: sisa akhir + retur + ditarik tidak boleh melebihi barang di rak.
  select p.nama, x.sisa_akhir + x.retur + x.ditarik as diisi, r.di_rak into v_r
    from jsonb_to_recordset(p_input) as x(produk_id uuid, sisa_akhir numeric, retur numeric, ditarik numeric)
    join (select i.produk_id, sum(i.sisa) as di_rak
            from public.surat_titip_item i
            join public.surat_titip s on s.id = i.surat_titip_id
           where s.kemitraan_id = v_m.id and i.sisa > 0
           group by i.produk_id) r on r.produk_id = x.produk_id
    join public.produk p on p.id = x.produk_id
   where x.sisa_akhir + x.retur + x.ditarik > r.di_rak
   order by p.nama
   limit 1;
  if found then
    raise exception '%: sisa akhir, retur, dan ditarik (%) melebihi barang di rak (%).',
      v_r.nama, v_r.diisi, v_r.di_rak using errcode = '22023';
  end if;

  if v_catatan is not null and char_length(v_catatan) > 500 then
    raise exception 'Catatan paling panjang 500 huruf.' using errcode = '22023';
  end if;

  -- Lokasi kunjungan (sama dengan surat titip) -------------------------------------------------
  v_lokasi := privat.titik_dari(p_lat, p_lng);
  if p_akurasi is not null and (p_akurasi < 0 or p_akurasi > 1000000) then
    raise exception 'Akurasi lokasi tidak valid.' using errcode = '22023';
  end if;
  select coalesce(t.lokasi, tm.lokasi) into v_pin
    from public.kemitraan k
    left join public.toko t on t.id = k.toko_id
    left join public.toko_mandiri tm on tm.id = k.toko_mandiri_id
   where k.id = v_m.id;

  -- Simpan nota -----------------------------------------------------------------------------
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
    -- Permintaan yang sama selesai lebih dulu di transaksi lain.
    select * into v_lama from public.nota where id_permintaan = p_id_permintaan;
    if v_lama.dibuat_oleh = v_saya and v_lama.kemitraan_id = p_kemitraan_id then
      return v_lama.id;
    end if;
    raise exception 'Kode permintaan sudah dipakai. Muat ulang halaman.' using errcode = '23505';
  end;

  insert into public.nota_versi (nota_id, versi, total_tagihan, dibuat_oleh)
  values (v_nota_id, 1, 0, v_saya)
  returning id into v_versi_id;

  insert into public.nota_input (nota_versi_id, produk_id, sisa_akhir, retur, ditarik)
  select v_versi_id, x.produk_id, x.sisa_akhir::integer, x.retur::integer, x.ditarik::integer
    from jsonb_to_recordset(p_input) as x(produk_id uuid, sisa_akhir numeric, retur numeric, ditarik numeric);

  -- Pembagian ke item pengantaran, per produk. Urutan item: diantar_pada lalu id item.
  insert into public.nota_baris (
    nota_versi_id, surat_titip_item_id, produk_id, sisa_awal, retur, ditarik, laku, sisa_akhir,
    harga_jual, harga_setor
  )
  with rak as (
    select i.id, i.produk_id, i.sisa, i.harga_jual, i.harga_setor, s.diantar_pada,
           x.sisa_akhir::integer as isi_sisa, x.retur::integer as isi_retur, x.ditarik::integer as isi_ditarik
      from public.surat_titip_item i
      join public.surat_titip s on s.id = i.surat_titip_id
      join jsonb_to_recordset(p_input) as x(produk_id uuid, sisa_akhir numeric, retur numeric, ditarik numeric)
        on x.produk_id = i.produk_id
     where s.kemitraan_id = v_m.id and i.sisa > 0
  ),
  -- 1. Sisa akhir dari pengantaran TERBARU: tiap item mengambil sisa akhir yang belum
  --    terpakai oleh item yang lebih baru, paling banyak sebesar sisanya.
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
  select v_versi_id, d.id, d.produk_id, d.sisa, d.bagian_retur, d.bagian_ditarik,
         d.keluar - d.bagian_retur - d.bagian_ditarik, d.bagian_sisa, d.harga_jual, d.harga_setor
    from langkah_ditarik d;

  select coalesce(sum(b.subtotal), 0) into v_total
    from public.nota_baris b where b.nota_versi_id = v_versi_id;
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

revoke execute on function
  public.hitung_sisa(uuid, jsonb, double precision, double precision, numeric, text, uuid)
  from public, anon;
grant execute on function
  public.hitung_sisa(uuid, jsonb, double precision, double precision, numeric, text, uuid)
  to authenticated;
