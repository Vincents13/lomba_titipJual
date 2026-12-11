-- Surat titip (pengantaran): UMKM mencatat barang yang diantar ke toko mitra.
--
-- Keputusan pemilik (PRD, "Antar dan hitung" dan "Lokasi kunjungan"):
--   * Stok dicatat per pengantaran. Setiap item mengunci harga jual dan harga setor dari
--     versi kontrak yang berlaku saat diantar. Usulan versi baru yang belum disetujui tidak
--     berpengaruh.
--   * Keputusan 11 Des: produk yang dinonaktifkan UMKM ditolak walau masih ada di kontrak.
--   * Surat titip tetap tersimpan walau GPS gagal atau izin lokasi ditolak. Status lokasi
--     dihitung dari pin toko terdaftar atau toko mandiri; tanpa pin, status kosong.
--   * Keputusan 10 Des: hitung sisa yang belum dikonfirmasi tidak menghalangi pengantaran.
--     Barang isi ulang masuk ke periode hitung berikutnya.
--
-- Tabel surat_titip dan surat_titip_item hanya punya kebijakan baca, jadi penulisan lewat
-- RPC SECURITY DEFINER yang memeriksa sendiri pemanggilnya.

-- ---------------------------------------------------------------------------
-- Status lokasi kunjungan. Logikanya sama dengan apps/web/lib/nota/status-lokasi.ts.
-- Dipakai ulang oleh RPC hitung sisa.
-- ---------------------------------------------------------------------------

create function privat.status_lokasi_kunjungan(
  p_lokasi extensions.geography,
  p_akurasi numeric,
  p_pin extensions.geography
)
returns public.status_lokasi
language plpgsql
stable
set search_path = ''
as $$
begin
  -- Toko (mandiri) tanpa pin: posisi kunjungan disimpan tanpa status.
  if p_pin is null then
    return null;
  end if;
  -- GPS gagal atau ditolak, atau akurasi terlalu buruk untuk dinilai.
  if p_lokasi is null or p_akurasi is null or p_akurasi < 0
     or p_akurasi > privat.pengaturan_angka('gps_akurasi_maks_m', 100) then
    return 'tidak_tersedia';
  end if;
  -- Dibulatkan ke sentimeter agar titik tepat di batas radius tetap dinilai sesuai.
  if round(extensions.st_distance(p_lokasi, p_pin)::numeric, 2)
     <= privat.pengaturan_angka('gps_radius_m', 200) then
    return 'sesuai';
  end if;
  return 'di_luar_area';
end;
$$;

revoke execute on function
  privat.status_lokasi_kunjungan(extensions.geography, numeric, extensions.geography)
  from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- UMKM: buat surat titip
-- p_item = [{"produk_id": uuid, "jumlah": bilangan bulat > 0, "kedaluwarsa": "YYYY-MM-DD"}]
-- p_id_permintaan: kunci idempoten dari form. Pengiriman ulang oleh pemanggil yang sama untuk
-- kemitraan yang sama mengembalikan surat titip yang sudah dibuat.
-- ---------------------------------------------------------------------------

create function public.buat_surat_titip(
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
  v_kontrak public.kontrak;
  v_lama public.surat_titip;
  v_pin extensions.geography;
  v_lokasi extensions.geography;
  v_akurasi numeric;
  v_catatan text := nullif(trim(p_catatan), '');
  v_id uuid;
  v_jumlah integer;
  v_unik integer;
  v_kosong integer;
  v_salah_jumlah integer;
  v_lewat integer;
  v_cocok integer;
  v_nonaktif text;
begin
  if v_saya is null or (select privat.peran_saya()) is distinct from 'umkm' then
    raise exception 'Hanya akun UMKM yang dapat membuat surat titip.' using errcode = '42501';
  end if;
  if p_id_permintaan is null then
    raise exception 'Permintaan tidak memiliki kode unik. Muat ulang halaman.' using errcode = '22023';
  end if;

  -- Pengiriman ulang: kembalikan hasil lama tanpa membuat baris baru.
  select * into v_lama from public.surat_titip where id_permintaan = p_id_permintaan;
  if found then
    if v_lama.dibuat_oleh = v_saya and v_lama.kemitraan_id = p_kemitraan_id then
      return v_lama.id;
    end if;
    raise exception 'Kode permintaan sudah dipakai. Muat ulang halaman.' using errcode = '23505';
  end if;

  -- FOR SHARE: surat titip lain boleh berjalan bersamaan, tetapi akhiri_kemitraan (FOR UPDATE)
  -- menunggu sampai pengantaran ini selesai sehingga syarat rak kosong tetap benar.
  select * into v_m from public.kemitraan where id = p_kemitraan_id for share;
  if not found or (v_m.umkm_id is distinct from v_saya and v_m.toko_id is distinct from v_saya) then
    raise exception 'Kemitraan tidak ditemukan.' using errcode = '42501';
  end if;
  if v_m.umkm_id is distinct from v_saya then
    raise exception 'Hanya UMKM pada kemitraan ini yang dapat membuat surat titip.' using errcode = '42501';
  end if;
  if v_m.status <> 'aktif' then
    raise exception 'Surat titip hanya bisa dibuat untuk kemitraan yang aktif.' using errcode = 'P0001';
  end if;

  select * into v_kontrak from public.kontrak_berlaku(v_m.id, now());
  if not found then
    raise exception 'Belum ada kesepakatan harga yang berlaku untuk kemitraan ini.' using errcode = 'P0001';
  end if;

  -- Isian barang ------------------------------------------------------------
  if p_item is null or jsonb_typeof(p_item) <> 'array' or jsonb_array_length(p_item) = 0 then
    raise exception 'Isi minimal satu barang yang diantar.' using errcode = '22023';
  end if;
  v_jumlah := jsonb_array_length(p_item);
  if v_jumlah > 30 then
    raise exception 'Satu surat titip paling banyak berisi 30 produk.' using errcode = '22023';
  end if;

  begin
    select count(*) filter (where x.produk_id is null or x.jumlah is null or x.kedaluwarsa is null),
           count(*) filter (where x.jumlah <> trunc(x.jumlah) or x.jumlah not between 1 and 100000),
           count(*) filter (where x.kedaluwarsa < privat.hari_ini_wib()),
           count(distinct x.produk_id),
           count(ki.produk_id)
      into v_kosong, v_salah_jumlah, v_lewat, v_unik, v_cocok
      from jsonb_to_recordset(p_item) as x(produk_id uuid, jumlah numeric, kedaluwarsa date)
      left join public.kontrak_item ki
        on ki.kontrak_id = v_kontrak.id and ki.produk_id = x.produk_id;
  exception when others then
    -- Teks bukan UUID, angka, atau tanggal yang tidak dapat dibaca.
    raise exception 'Isian barang tidak valid. Periksa produk, jumlah, dan tanggal kedaluwarsa.'
      using errcode = '22023';
  end;

  if v_kosong > 0 then
    raise exception 'Isi produk, jumlah, dan tanggal kedaluwarsa setiap barang.' using errcode = '22023';
  end if;
  if v_salah_jumlah > 0 then
    raise exception 'Jumlah setiap barang harus bilangan bulat antara 1 dan 100.000.' using errcode = '22023';
  end if;
  if v_unik <> v_jumlah then
    raise exception 'Ada produk yang tercantum lebih dari sekali.' using errcode = '22023';
  end if;
  if v_cocok <> v_jumlah then
    raise exception 'Ada produk yang tidak termasuk kesepakatan yang berlaku.' using errcode = '22023';
  end if;
  -- Keputusan pemilik 11 Des: produk nonaktif tidak boleh diantar lagi walau masih ada di
  -- kontrak. Barang yang sudah di rak tetap dihitung seperti biasa.
  select string_agg(p.nama, ', ' order by p.nama) into v_nonaktif
    from jsonb_to_recordset(p_item) as x(produk_id uuid)
    join public.produk p on p.id = x.produk_id
   where not p.aktif;
  if v_nonaktif is not null then
    raise exception '% sedang nonaktif. Aktifkan lagi di Produk saya untuk mengantarnya.', v_nonaktif
      using errcode = '22023';
  end if;
  if v_lewat > 0 then
    raise exception 'Tanggal kedaluwarsa tidak boleh sebelum hari ini.' using errcode = '22023';
  end if;

  if v_catatan is not null and char_length(v_catatan) > 500 then
    raise exception 'Catatan paling panjang 500 huruf.' using errcode = '22023';
  end if;

  -- Lokasi kunjungan ------------------------------------------------------------
  -- Lintang dan bujur diisi berpasangan; keduanya kosong berarti GPS tidak tersedia.
  v_lokasi := privat.titik_dari(p_lat, p_lng);
  if p_akurasi is not null and (p_akurasi < 0 or p_akurasi > 1000000) then
    raise exception 'Akurasi lokasi tidak valid.' using errcode = '22023';
  end if;
  v_akurasi := case when v_lokasi is not null then round(p_akurasi, 1) end;

  select coalesce(t.lokasi, tm.lokasi) into v_pin
    from public.kemitraan k
    left join public.toko t on t.id = k.toko_id
    left join public.toko_mandiri tm on tm.id = k.toko_mandiri_id
   where k.id = v_m.id;

  -- Simpan ------------------------------------------------------------------------
  begin
    insert into public.surat_titip (
      kemitraan_id, kontrak_id, lokasi, akurasi_m, status_lokasi, catatan, dibuat_oleh, id_permintaan
    )
    values (
      v_m.id, v_kontrak.id, v_lokasi, v_akurasi,
      -- Dinilai dengan akurasi asli (belum dibulatkan), sama seperti pratinjau di form.
      privat.status_lokasi_kunjungan(v_lokasi, case when v_lokasi is not null then p_akurasi end, v_pin),
      v_catatan, v_saya, p_id_permintaan
    )
    returning id into v_id;
  exception when unique_violation then
    -- Permintaan yang sama selesai lebih dulu di transaksi lain.
    select * into v_lama from public.surat_titip where id_permintaan = p_id_permintaan;
    if v_lama.dibuat_oleh = v_saya and v_lama.kemitraan_id = p_kemitraan_id then
      return v_lama.id;
    end if;
    raise exception 'Kode permintaan sudah dipakai. Muat ulang halaman.' using errcode = '23505';
  end;

  -- Harga disalin dari versi kontrak yang berlaku; sisa awal sama dengan jumlah diantar.
  insert into public.surat_titip_item (
    surat_titip_id, produk_id, jumlah, sisa, kedaluwarsa, harga_jual, harga_setor
  )
  select v_id, x.produk_id, x.jumlah::integer, x.jumlah::integer, x.kedaluwarsa,
         ki.harga_jual, ki.harga_setor
    from jsonb_to_recordset(p_item) as x(produk_id uuid, jumlah numeric, kedaluwarsa date)
    join public.kontrak_item ki
      on ki.kontrak_id = v_kontrak.id and ki.produk_id = x.produk_id;

  return v_id;
end;
$$;

revoke execute on function
  public.buat_surat_titip(uuid, jsonb, double precision, double precision, numeric, text, uuid)
  from public, anon;
grant execute on function
  public.buat_surat_titip(uuid, jsonb, double precision, double precision, numeric, text, uuid)
  to authenticated;
