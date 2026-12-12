-- Tautan nota WhatsApp: lihat nota tanpa login, aksi tanpa login untuk toko mandiri, dan klaim
-- profil toko mandiri.
--
-- Keputusan pemilik (PRD, "Konfirmasi dan lunasi", 12 Des):
--   * Aksi lewat tautan tanpa login (konfirmasi, sanggah, tandai bayar) HANYA untuk nota toko
--     mandiri. Nota toko terdaftar lewat tautan hanya bisa dilihat; untuk menanggapi, toko masuk
--     ke akunnya. Ini mencegah UMKM pemegang tautan mengonfirmasi notanya sendiri.
--   * Klaim profil hanya mencatat toko_mandiri.diklaim_toko_id dan memberi tahu UMKM. Kemitraan
--     lama tidak dipindah.
--   * Tandai bayar lewat tautan tanpa bukti (hanya metode dan catatan).
--
-- Token: 24 byte acak dalam hex (48 huruf). Hanya extensions.digest(token, 'sha256') yang
-- disimpan di nota_tautan.token_hash; token mentah dikembalikan sekali ke UMKM dan tidak pernah
-- disimpan. Tautan tidak berlaku bila dicabut, kedaluwarsa, sudah 10 kali gagal, atau notanya
-- lunas. Semua jalur lunas, termasuk job lunas otomatis (20261209120000_job_harian.sql), sudah
-- mencabut tautan; pemeriksaan status lunas di tautan_berlaku adalah pengaman kedua.
--
-- Lihat dan aksi tanpa login hanya dapat dipanggil service_role: pemegang tautan tidak punya
-- sesi, jadi server Next.js memanggilnya dengan kunci rahasia setelah membaca token dari URL.
-- Dengan begitu fungsi ini tidak terbuka untuk anon (tidak bisa ditebak lewat API publik) dan
-- server dapat menambah pembatasan laju sendiri.

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- Pembantu
-- ---------------------------------------------------------------------------

-- Mencari tautan lewat hash token. Semua kasus ditolak dengan pesan yang sama agar pemegang
-- token tidak tahu alasannya (token salah, dicabut, kedaluwarsa, terlalu banyak gagal, lunas).
create function privat.tautan_berlaku(p_token text)
returns public.nota_tautan
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v public.nota_tautan;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{48}$' then
    raise exception 'Tautan tidak berlaku. Minta tautan baru ke UMKM.' using errcode = 'P0001';
  end if;
  select t.* into v
    from public.nota_tautan t
    join public.nota n on n.id = t.nota_id
   where t.token_hash = extensions.digest(p_token, 'sha256')
     and t.dicabut_pada is null
     and t.kedaluwarsa_pada > now()
     and t.percobaan_gagal < 10
     and n.status <> 'lunas';
  if not found then
    raise exception 'Tautan tidak berlaku. Minta tautan baru ke UMKM.' using errcode = 'P0001';
  end if;
  return v;
end;
$$;

-- Menolak nota toko terdaftar untuk aksi tanpa login.
create function privat.pastikan_nota_toko_mandiri(p_nota_id uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.nota n join public.kemitraan k on k.id = n.kemitraan_id
     where n.id = p_nota_id and k.toko_id is not null
  ) then
    raise exception 'Masuk ke akun toko untuk menanggapi nota ini.' using errcode = 'P0001';
  end if;
end;
$$;

-- Galat aksi tanpa login: tambah percobaan_gagal (tersimpan karena tidak di-raise ulang).
create function privat.catat_gagal_tautan(p_tautan_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.nota_tautan set percobaan_gagal = percobaan_gagal + 1 where id = p_tautan_id;
$$;

-- ---------------------------------------------------------------------------
-- UMKM membuat tautan (authenticated)
-- ---------------------------------------------------------------------------

create function public.buat_tautan_nota(p_nota_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status public.status_nota;
  v_token text := encode(extensions.gen_random_bytes(24), 'hex');
begin
  perform privat.pastikan_umkm_nota(p_nota_id, 'membuat tautan nota');

  select n.status into v_status from public.nota n where n.id = p_nota_id for update;
  if v_status = 'lunas' then
    raise exception 'Nota ini sudah lunas.' using errcode = 'P0001';
  end if;

  -- Satu tautan aktif per nota: tautan lama berhenti berlaku.
  update public.nota_tautan set dicabut_pada = now()
   where nota_id = p_nota_id and dicabut_pada is null;

  insert into public.nota_tautan (nota_id, token_hash, kedaluwarsa_pada)
  values (
    p_nota_id,
    extensions.digest(v_token, 'sha256'),
    now() + make_interval(days => privat.pengaturan_angka('tautan_nota_berlaku_hari', 30))
  );

  return v_token;
end;
$$;

-- ---------------------------------------------------------------------------
-- Lihat nota lewat tautan (service_role). Tidak mengubah apa pun.
-- Tanpa nomor WA, alamat, lokasi, modal, atau data pribadi lain.
-- ---------------------------------------------------------------------------

create function public.lihat_tautan_nota(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_tautan public.nota_tautan := privat.tautan_berlaku(p_token);
  v public.nota;
  v_m public.kemitraan;
  v_nama record;
  v_versi_id uuid;
  v_diklaim boolean;
begin
  select * into v from public.nota where id = v_tautan.nota_id;
  select * into v_m from public.kemitraan where id = v.kemitraan_id;
  select * into v_nama from privat.nama_pihak_nota(v.kemitraan_id);
  select id into v_versi_id from public.nota_versi where nota_id = v.id and versi = v.versi_berlaku;
  select m.diklaim_toko_id is not null into v_diklaim
    from public.toko_mandiri m where m.id = v_m.toko_mandiri_id;

  return jsonb_build_object(
    'nomor', v.nomor,
    'status', v.status,
    'versi_berlaku', v.versi_berlaku,
    'total_tagihan', v.total_tagihan,
    'dihitung_pada', v.dihitung_pada,
    'jatuh_tempo', v.jatuh_tempo,
    'nama_umkm', v_nama.p_nama_umkm,
    'nama_toko', v_nama.p_nama_toko,
    'toko_terdaftar', v_m.toko_id is not null,
    'toko_mandiri_id', case when v_m.toko_id is null then v_m.toko_mandiri_id end,
    'sudah_diklaim', coalesce(v_diklaim, false),
    -- Per produk dan harga terkunci, seperti struk di aplikasi.
    'baris', coalesce((
      select jsonb_agg(jsonb_build_object(
               'nama', g.nama, 'satuan', g.satuan, 'dititip', g.dititip, 'sisa_akhir', g.sisa_akhir,
               'retur', g.retur, 'ditarik', g.ditarik, 'laku', g.laku, 'harga_jual', g.harga_jual,
               'harga_setor', g.harga_setor, 'subtotal', g.subtotal)
             order by g.nama, g.harga_setor)
        from (
          select p.nama, p.satuan, b.harga_jual, b.harga_setor,
                 sum(b.sisa_awal)::integer as dititip, sum(b.sisa_akhir)::integer as sisa_akhir,
                 sum(b.retur)::integer as retur, sum(b.ditarik)::integer as ditarik,
                 sum(b.laku)::integer as laku, sum(b.subtotal)::bigint as subtotal
            from public.nota_baris b
            join public.produk p on p.id = b.produk_id
           where b.nota_versi_id = v_versi_id
           group by p.id, p.nama, p.satuan, b.harga_jual, b.harga_setor
        ) g
    ), '[]'::jsonb)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Aksi tanpa login, hanya toko mandiri (service_role)
-- Tautan tidak berlaku dan nota toko terdaftar ditolak dengan raise (tidak menambah
-- percobaan_gagal). Galat dari fungsi inti ditangkap: percobaan_gagal tautan bertambah dan
-- tersimpan, lalu dikembalikan {ok: false, pesan}.
-- ---------------------------------------------------------------------------

create function public.konfirmasi_lewat_tautan(p_token text, p_versi integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tautan public.nota_tautan := privat.tautan_berlaku(p_token);
begin
  perform privat.pastikan_nota_toko_mandiri(v_tautan.nota_id);
  begin
    perform privat.konfirmasi_nota_inti(v_tautan.nota_id, p_versi, null, true);
  exception when others then
    perform privat.catat_gagal_tautan(v_tautan.id);
    return jsonb_build_object('ok', false, 'pesan', sqlerrm);
  end;
  return jsonb_build_object('ok', true, 'pesan', null);
end;
$$;

create function public.sanggah_lewat_tautan(p_token text, p_versi integer, p_alasan text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tautan public.nota_tautan := privat.tautan_berlaku(p_token);
begin
  perform privat.pastikan_nota_toko_mandiri(v_tautan.nota_id);
  begin
    perform privat.sanggah_nota_inti(v_tautan.nota_id, p_versi, p_alasan, null, true);
  exception when others then
    perform privat.catat_gagal_tautan(v_tautan.id);
    return jsonb_build_object('ok', false, 'pesan', sqlerrm);
  end;
  return jsonb_build_object('ok', true, 'pesan', null);
end;
$$;

-- Tanpa bukti (keputusan 12 Des): p_bukti_path selalu kosong.
create function public.tandai_bayar_lewat_tautan(
  p_token text,
  p_metode public.metode_bayar,
  p_catatan text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tautan public.nota_tautan := privat.tautan_berlaku(p_token);
begin
  perform privat.pastikan_nota_toko_mandiri(v_tautan.nota_id);
  begin
    perform privat.tandai_sudah_bayar_inti(v_tautan.nota_id, p_metode, null, p_catatan, null, true);
  exception when others then
    perform privat.catat_gagal_tautan(v_tautan.id);
    return jsonb_build_object('ok', false, 'pesan', sqlerrm);
  end;
  return jsonb_build_object('ok', true, 'pesan', null);
end;
$$;

-- ---------------------------------------------------------------------------
-- Klaim profil toko mandiri (authenticated, akun toko yang sudah mengisi profil)
-- ---------------------------------------------------------------------------

create function public.klaim_toko_mandiri(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saya uuid := (select auth.uid());
  v_tautan public.nota_tautan;
  v_mandiri public.toko_mandiri;
  v_kemitraan_id uuid;
begin
  if v_saya is null
     or (select p.peran from public.profiles p where p.id = v_saya) is distinct from 'toko'
     or not exists (select 1 from public.toko t where t.id = v_saya) then
    raise exception 'Hanya akun toko yang sudah mengisi profil yang bisa mengklaim toko ini.'
      using errcode = '42501';
  end if;

  v_tautan := privat.tautan_berlaku(p_token);

  select k.id into v_kemitraan_id
    from public.nota n join public.kemitraan k on k.id = n.kemitraan_id
   where n.id = v_tautan.nota_id and k.toko_mandiri_id is not null;
  if not found then
    raise exception 'Tautan ini bukan untuk toko mandiri.' using errcode = 'P0001';
  end if;
  select m.* into v_mandiri
    from public.toko_mandiri m
   where m.id = (select k.toko_mandiri_id from public.kemitraan k where k.id = v_kemitraan_id)
     for update;

  if v_mandiri.diklaim_toko_id = v_saya then
    return v_mandiri.id;
  end if;
  if v_mandiri.diklaim_toko_id is not null then
    raise exception 'Profil ini sudah diklaim toko lain.' using errcode = 'P0001';
  end if;

  update public.toko_mandiri set diklaim_toko_id = v_saya where id = v_mandiri.id;

  perform privat.kirim_notifikasi(
    v_mandiri.umkm_id, 'toko_mandiri_diklaim',
    v_mandiri.nama || ' sekarang punya akun TitipJual',
    'Catatan toko mandiri dan kesepakatannya tetap seperti sebelumnya.',
    -- Halaman toko mandiri UMKM memakai id kemitraan (app/umkm/(aplikasi)/toko-mandiri/[id]).
    '/umkm/toko-mandiri/' || v_kemitraan_id);

  return v_mandiri.id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Hak menjalankan
-- ---------------------------------------------------------------------------

revoke execute on function
  privat.tautan_berlaku(text),
  privat.pastikan_nota_toko_mandiri(uuid),
  privat.catat_gagal_tautan(uuid)
  from public, anon, authenticated;

revoke execute on function
  public.lihat_tautan_nota(text),
  public.konfirmasi_lewat_tautan(text, integer),
  public.sanggah_lewat_tautan(text, integer, text),
  public.tandai_bayar_lewat_tautan(text, public.metode_bayar, text)
  from public, anon, authenticated;
grant execute on function
  public.lihat_tautan_nota(text),
  public.konfirmasi_lewat_tautan(text, integer),
  public.sanggah_lewat_tautan(text, integer, text),
  public.tandai_bayar_lewat_tautan(text, public.metode_bayar, text)
  to service_role;

revoke execute on function
  public.buat_tautan_nota(uuid),
  public.klaim_toko_mandiri(text)
  from public, anon;
grant execute on function
  public.buat_tautan_nota(uuid),
  public.klaim_toko_mandiri(text)
  to authenticated;
