-- Skema awal TitipJual, bagian 2: kemitraan, kontrak berversi, chat, dan pengantaran.
-- Kontrak, kemitraan, dan surat titip ditulis lewat RPC (tugas H3), jadi di sini
-- hanya ada kebijakan baca. Chat boleh ditulis langsung oleh pihak kemitraan.

create type public.status_kemitraan as enum ('diajukan', 'aktif', 'ditolak', 'berakhir');

create type public.jenis_jatuh_tempo as enum ('saat_kunjungan', 'h_plus', 'tanggal_tetap');

create type public.status_lokasi as enum ('sesuai', 'di_luar_area', 'tidak_tersedia');

-- ---------------------------------------------------------------------------
-- Kemitraan: UMKM dengan toko terdaftar, atau UMKM dengan toko mandiri
-- (kesepakatan catatan). Tepat satu jenis toko terisi.
-- ---------------------------------------------------------------------------

create table public.kemitraan (
  id uuid primary key default gen_random_uuid(),
  umkm_id uuid not null references public.umkm (id) on delete restrict,
  toko_id uuid references public.toko (id) on delete restrict,
  toko_mandiri_id uuid references public.toko_mandiri (id) on delete restrict,
  status public.status_kemitraan not null default 'diajukan',
  dibuat_pada timestamptz not null default now(),
  diubah_pada timestamptz not null default now(),
  constraint kemitraan_satu_jenis_toko check (num_nonnulls(toko_id, toko_mandiri_id) = 1)
);

-- Satu kemitraan berjalan per pasangan.
create unique index kemitraan_toko_berjalan_unik
  on public.kemitraan (umkm_id, toko_id)
  where toko_id is not null and status in ('diajukan', 'aktif');

create unique index kemitraan_toko_mandiri_berjalan_unik
  on public.kemitraan (umkm_id, toko_mandiri_id)
  where toko_mandiri_id is not null and status in ('diajukan', 'aktif');

create index kemitraan_toko_idx on public.kemitraan (toko_id);
create index kemitraan_toko_mandiri_idx on public.kemitraan (toko_mandiri_id);

create trigger kemitraan_diubah_pada
  before update on public.kemitraan
  for each row execute function privat.set_diubah_pada();

create function privat.adalah_pihak_kemitraan(p_kemitraan_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.kemitraan k
     where k.id = p_kemitraan_id
       and (select auth.uid()) in (k.umkm_id, k.toko_id)
  );
$$;

-- ---------------------------------------------------------------------------
-- Kontrak berversi. Baris tidak pernah diedit isinya; perubahan menjadi versi baru.
-- Versi berlaku pada waktu t = versi tertinggi dengan berlaku_sejak <= t.
-- Toko terdaftar: berlaku setelah kedua pihak setuju.
-- Toko mandiri: berlaku saat UMKM menyimpan (disetujui_toko_pada tetap kosong).
-- ---------------------------------------------------------------------------

create table public.kontrak (
  id uuid primary key default gen_random_uuid(),
  kemitraan_id uuid not null references public.kemitraan (id) on delete restrict,
  versi integer not null check (versi >= 1),
  jenis_jatuh_tempo public.jenis_jatuh_tempo not null,
  -- Untuk h_plus: jumlah hari setelah nota terbit.
  jatuh_tempo_hari integer,
  -- Untuk tanggal_tetap: tanggal 1–28 setiap bulan.
  jatuh_tempo_tanggal integer,
  aturan_retur text not null check (char_length(aturan_retur) between 1 and 1000),
  catatan text check (char_length(catatan) <= 1000),
  diusulkan_oleh uuid not null references public.profiles (id),
  disetujui_umkm_pada timestamptz,
  disetujui_toko_pada timestamptz,
  berlaku_sejak timestamptz,
  dibuat_pada timestamptz not null default now(),
  constraint kontrak_versi_unik unique (kemitraan_id, versi),
  -- Ditulis dengan "is not null" lebih dulu: perbandingan dengan NULL menghasilkan NULL,
  -- dan CHECK menganggap NULL lolos.
  constraint kontrak_jatuh_tempo_sesuai check (
    case jenis_jatuh_tempo
      when 'saat_kunjungan' then
        jatuh_tempo_hari is null and jatuh_tempo_tanggal is null
      when 'h_plus' then
        jatuh_tempo_hari is not null and jatuh_tempo_hari between 1 and 90
        and jatuh_tempo_tanggal is null
      when 'tanggal_tetap' then
        jatuh_tempo_tanggal is not null and jatuh_tempo_tanggal between 1 and 28
        and jatuh_tempo_hari is null
    end
  )
);

create index kontrak_berlaku_idx on public.kontrak (kemitraan_id, berlaku_sejak desc);

-- Harga per produk dalam satu versi kontrak.
create table public.kontrak_item (
  kontrak_id uuid not null references public.kontrak (id) on delete cascade,
  produk_id uuid not null references public.produk (id) on delete restrict,
  harga_jual integer not null check (harga_jual > 0),
  harga_setor integer not null check (harga_setor > 0 and harga_setor <= harga_jual),
  primary key (kontrak_id, produk_id)
);

create index kontrak_item_produk_idx on public.kontrak_item (produk_id);

-- ---------------------------------------------------------------------------
-- Chat yang melekat pada satu pengajuan (hanya kemitraan dengan toko terdaftar).
-- ---------------------------------------------------------------------------

create table public.pesan (
  id bigint generated always as identity primary key,
  kemitraan_id uuid not null references public.kemitraan (id) on delete cascade,
  pengirim_id uuid not null default auth.uid() references public.profiles (id),
  isi text not null check (char_length(isi) between 1 and 2000),
  dibuat_pada timestamptz not null default now()
);

create index pesan_kemitraan_idx on public.pesan (kemitraan_id, dibuat_pada);

-- ---------------------------------------------------------------------------
-- Pengantaran (surat titip). Setiap item mengunci harga dari versi kontrak saat
-- diantar dan menyimpan sisa terkini yang diperbarui RPC saat nota dikonfirmasi.
-- ---------------------------------------------------------------------------

create table public.surat_titip (
  id uuid primary key default gen_random_uuid(),
  kemitraan_id uuid not null references public.kemitraan (id) on delete restrict,
  kontrak_id uuid not null references public.kontrak (id) on delete restrict,
  diantar_pada timestamptz not null default now(),
  lokasi extensions.geography(point, 4326),
  akurasi_m numeric(8, 1) check (akurasi_m >= 0),
  -- Kosong untuk toko mandiri tanpa pin.
  status_lokasi public.status_lokasi,
  catatan text check (char_length(catatan) <= 500),
  dibuat_oleh uuid not null references public.profiles (id),
  -- Kunci idempoten: pengiriman ulang permintaan yang sama tidak membuat surat baru.
  id_permintaan uuid not null unique,
  dibuat_pada timestamptz not null default now()
);

create index surat_titip_kemitraan_idx on public.surat_titip (kemitraan_id, diantar_pada);

create table public.surat_titip_item (
  id uuid primary key default gen_random_uuid(),
  surat_titip_id uuid not null references public.surat_titip (id) on delete restrict,
  produk_id uuid not null references public.produk (id) on delete restrict,
  jumlah integer not null check (jumlah > 0),
  sisa integer not null check (sisa >= 0 and sisa <= jumlah),
  kedaluwarsa date not null,
  harga_jual integer not null check (harga_jual > 0),
  harga_setor integer not null check (harga_setor > 0 and harga_setor <= harga_jual)
);

create index surat_titip_item_surat_idx on public.surat_titip_item (surat_titip_id);
create index surat_titip_item_produk_idx on public.surat_titip_item (produk_id);

-- ---------------------------------------------------------------------------
-- Hak akses dan RLS
-- ---------------------------------------------------------------------------

alter table public.kemitraan enable row level security;
alter table public.kontrak enable row level security;
alter table public.kontrak_item enable row level security;
alter table public.pesan enable row level security;
alter table public.surat_titip enable row level security;
alter table public.surat_titip_item enable row level security;

revoke all on public.kemitraan, public.kontrak, public.kontrak_item, public.pesan,
  public.surat_titip, public.surat_titip_item
  from anon, authenticated;

grant select on public.kemitraan, public.kontrak, public.kontrak_item, public.pesan,
  public.surat_titip, public.surat_titip_item
  to authenticated;
grant insert (kemitraan_id, isi) on public.pesan to authenticated;

create policy "kemitraan dibaca para pihak" on public.kemitraan
  for select to authenticated
  using ((select auth.uid()) in (umkm_id, toko_id));

create policy "kontrak dibaca para pihak" on public.kontrak
  for select to authenticated
  using (privat.adalah_pihak_kemitraan(kemitraan_id));

create policy "item kontrak dibaca para pihak" on public.kontrak_item
  for select to authenticated
  using (exists (
    select 1 from public.kontrak k
     where k.id = kontrak_id and privat.adalah_pihak_kemitraan(k.kemitraan_id)
  ));

create policy "pesan dibaca para pihak" on public.pesan
  for select to authenticated
  using (privat.adalah_pihak_kemitraan(kemitraan_id));

create policy "pesan dikirim para pihak" on public.pesan
  for insert to authenticated
  with check (
    pengirim_id = (select auth.uid())
    and privat.adalah_pihak_kemitraan(kemitraan_id)
    and exists (
      select 1 from public.kemitraan k
       where k.id = kemitraan_id and k.toko_id is not null
         and k.status in ('diajukan', 'aktif')
    )
  );

create policy "surat titip dibaca para pihak" on public.surat_titip
  for select to authenticated
  using (privat.adalah_pihak_kemitraan(kemitraan_id));

create policy "item surat titip dibaca para pihak" on public.surat_titip_item
  for select to authenticated
  using (exists (
    select 1 from public.surat_titip s
     where s.id = surat_titip_id and privat.adalah_pihak_kemitraan(s.kemitraan_id)
  ));

grant all on public.kemitraan, public.kontrak, public.kontrak_item, public.pesan,
  public.surat_titip, public.surat_titip_item
  to service_role;
