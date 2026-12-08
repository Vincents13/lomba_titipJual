-- Skema awal TitipJual, bagian 3: hitung sisa, nota berversi, pembayaran, tautan WA,
-- notifikasi, pengaturan, dan label Sedang Merintis.
-- Semua perubahan nota dan pembayaran ditulis lewat RPC (tugas H4–H5).

-- Status yang disimpan. "Terlambat" diturunkan saat dibaca: belum_dibayar dan
-- jatuh tempo sudah lewat. "disanggah" = toko memilih "Ada yang tidak sesuai".
create type public.status_nota as enum (
  'menunggu_konfirmasi', 'disanggah', 'belum_dibayar', 'dibayar_menurut_toko',
  'bermasalah', 'lunas'
);

create type public.metode_bayar as enum ('transfer', 'tunai');

create type public.status_pembayaran as enum ('menunggu', 'diterima', 'ditolak');

create type public.jenis_peristiwa_nota as enum (
  'terbit', 'dikonfirmasi', 'disanggah', 'direvisi', 'ditandai_bayar',
  'uang_diterima', 'belum_diterima', 'lunas_otomatis'
);

-- ---------------------------------------------------------------------------
-- Nota: satu hitung sisa (kunjungan) = satu nota. Nomor tetap walau direvisi.
-- ---------------------------------------------------------------------------

create table public.nota (
  id uuid primary key default gen_random_uuid(),
  nomor text not null unique,
  kemitraan_id uuid not null references public.kemitraan (id) on delete restrict,
  -- Versi kontrak saat kunjungan, sumber aturan jatuh tempo.
  kontrak_id uuid not null references public.kontrak (id) on delete restrict,
  status public.status_nota not null default 'menunggu_konfirmasi',
  versi_berlaku integer not null default 1 check (versi_berlaku >= 1),
  -- Salinan total dari versi yang berlaku, untuk daftar dan reputasi.
  total_tagihan bigint not null default 0 check (total_tagihan >= 0),
  dihitung_pada timestamptz not null default now(),
  lokasi extensions.geography(point, 4326),
  akurasi_m numeric(8, 1) check (akurasi_m >= 0),
  status_lokasi public.status_lokasi,
  jatuh_tempo date,
  dikonfirmasi_pada timestamptz,
  lunas_pada timestamptz,
  dibuat_oleh uuid not null references public.profiles (id),
  id_permintaan uuid not null unique,
  dibuat_pada timestamptz not null default now(),
  diubah_pada timestamptz not null default now()
);

create index nota_kemitraan_idx on public.nota (kemitraan_id, dihitung_pada desc);
-- Untuk job harian (terlambat, lunas otomatis).
create index nota_status_jatuh_tempo_idx on public.nota (status, jatuh_tempo)
  where status <> 'lunas';

create trigger nota_diubah_pada
  before update on public.nota
  for each row execute function privat.set_diubah_pada();

create function privat.adalah_pihak_nota(p_nota_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.nota n
      join public.kemitraan k on k.id = n.kemitraan_id
     where n.id = p_nota_id
       and (select auth.uid()) in (k.umkm_id, k.toko_id)
  );
$$;

-- Setiap revisi menambah versi. Versi lama tetap tersimpan untuk ditelusuri.
create table public.nota_versi (
  id uuid primary key default gen_random_uuid(),
  nota_id uuid not null references public.nota (id) on delete cascade,
  versi integer not null check (versi >= 1),
  total_tagihan bigint not null check (total_tagihan >= 0),
  alasan_revisi text check (char_length(alasan_revisi) <= 1000),
  dibuat_oleh uuid not null references public.profiles (id),
  dibuat_pada timestamptz not null default now(),
  constraint nota_versi_unik unique (nota_id, versi)
);

-- Isian UMKM per produk: total sisa akhir, retur, dan ditarik.
create table public.nota_input (
  nota_versi_id uuid not null references public.nota_versi (id) on delete cascade,
  produk_id uuid not null references public.produk (id) on delete restrict,
  sisa_akhir integer not null check (sisa_akhir >= 0),
  retur integer not null check (retur >= 0),
  ditarik integer not null check (ditarik >= 0),
  primary key (nota_versi_id, produk_id)
);

-- Hasil pembagian ke tiap item pengantaran dengan harga terkunci.
create table public.nota_baris (
  id uuid primary key default gen_random_uuid(),
  nota_versi_id uuid not null references public.nota_versi (id) on delete cascade,
  surat_titip_item_id uuid not null references public.surat_titip_item (id) on delete restrict,
  produk_id uuid not null references public.produk (id) on delete restrict,
  sisa_awal integer not null check (sisa_awal >= 0),
  retur integer not null check (retur >= 0),
  ditarik integer not null check (ditarik >= 0),
  laku integer not null check (laku >= 0),
  sisa_akhir integer not null check (sisa_akhir >= 0),
  harga_jual integer not null check (harga_jual > 0),
  harga_setor integer not null check (harga_setor > 0),
  subtotal bigint generated always as (laku::bigint * harga_setor) stored,
  constraint nota_baris_jumlah_seimbang check (retur + ditarik + laku + sisa_akhir = sisa_awal),
  constraint nota_baris_item_unik unique (nota_versi_id, surat_titip_item_id)
);

create index nota_baris_item_idx on public.nota_baris (surat_titip_item_id);

-- Riwayat: siapa melakukan apa, kapan, pada versi berapa, dengan alasan apa.
create table public.nota_peristiwa (
  id bigint generated always as identity primary key,
  nota_id uuid not null references public.nota (id) on delete cascade,
  jenis public.jenis_peristiwa_nota not null,
  versi integer not null,
  -- Kosong bila dilakukan lewat tautan (toko mandiri) atau oleh job sistem.
  pelaku_id uuid references public.profiles (id),
  via_tautan boolean not null default false,
  alasan text check (char_length(alasan) <= 1000),
  dibuat_pada timestamptz not null default now()
);

create index nota_peristiwa_nota_idx on public.nota_peristiwa (nota_id, dibuat_pada);

-- ---------------------------------------------------------------------------
-- Pembayaran. Toko (atau UMKM bila menandai langsung) mencatat; UMKM menanggapi.
-- Tanggal ditandai_pada dipakai reputasi "setor tepat waktu".
-- ---------------------------------------------------------------------------

create table public.pembayaran (
  id uuid primary key default gen_random_uuid(),
  nota_id uuid not null references public.nota (id) on delete restrict,
  metode public.metode_bayar not null,
  jumlah bigint not null check (jumlah > 0),
  bukti_path text,
  ditandai_oleh uuid references public.profiles (id),
  via_tautan boolean not null default false,
  ditandai_pada timestamptz not null default now(),
  status public.status_pembayaran not null default 'menunggu',
  ditanggapi_pada timestamptz,
  catatan text check (char_length(catatan) <= 500)
);

create index pembayaran_nota_idx on public.pembayaran (nota_id, ditandai_pada desc);

-- ---------------------------------------------------------------------------
-- Tautan WA untuk satu nota. Hanya hash token yang disimpan. Diakses server
-- dengan kunci rahasia, sehingga tidak ada kebijakan untuk anon/authenticated.
-- ---------------------------------------------------------------------------

create table public.nota_tautan (
  id uuid primary key default gen_random_uuid(),
  nota_id uuid not null references public.nota (id) on delete cascade,
  token_hash bytea not null unique,
  kedaluwarsa_pada timestamptz not null,
  dicabut_pada timestamptz,
  percobaan_gagal integer not null default 0 check (percobaan_gagal >= 0),
  dibuat_pada timestamptz not null default now()
);

create index nota_tautan_nota_idx on public.nota_tautan (nota_id);

-- ---------------------------------------------------------------------------
-- Notifikasi, pengaturan, label
-- ---------------------------------------------------------------------------

create table public.notifikasi (
  id bigint generated always as identity primary key,
  penerima_id uuid not null references public.profiles (id) on delete cascade,
  jenis text not null check (char_length(jenis) between 1 and 40),
  judul text not null check (char_length(judul) between 1 and 120),
  isi text check (char_length(isi) <= 500),
  -- Jalur internal aplikasi, misalnya /umkm/nota/<id>.
  tautan text check (tautan like '/%'),
  dibaca_pada timestamptz,
  dibuat_pada timestamptz not null default now()
);

create index notifikasi_penerima_idx on public.notifikasi (penerima_id, dibuat_pada desc);

-- Angka yang dapat diubah admin tanpa mengubah kode.
create table public.pengaturan (
  kunci text primary key,
  nilai jsonb not null,
  keterangan text not null,
  diubah_pada timestamptz not null default now()
);

create trigger pengaturan_diubah_pada
  before update on public.pengaturan
  for each row execute function privat.set_diubah_pada();

insert into public.pengaturan (kunci, nilai, keterangan) values
  ('label_lama_usaha', '["kurang_1_tahun", "1_2_tahun"]', 'Syarat label: pilihan lama usaha yang memenuhi (usia usaha <= 2 tahun).'),
  ('label_rentang_omzet', '["kurang_5_juta", "5_25_juta"]', 'Syarat label: pilihan rentang omzet yang memenuhi (omzet <= Rp25 juta per bulan).'),
  ('label_toko_aktif_kurang_dari', '5', 'Syarat label: jumlah toko aktif kurang dari angka ini.'),
  ('label_syarat_minimal', '2', 'Jumlah syarat label yang harus terpenuhi.'),
  ('label_masa_hari', '90', 'Masa maksimal label sejak pertama diberikan (hari).'),
  ('toko_aktif_hari', '30', 'Toko aktif bila ada pengantaran atau nota dalam sekian hari terakhir.'),
  ('lunas_otomatis_hari', '7', 'Nota lunas otomatis sekian hari setelah toko menandai bayar.'),
  ('pengingat_lunas_hari', '[3, 6]', 'Hari pengiriman pengingat kepada UMKM sebelum lunas otomatis.'),
  ('gps_radius_m', '200', 'Jarak maksimal ke pin toko untuk status Sesuai lokasi (meter).'),
  ('gps_akurasi_maks_m', '100', 'Akurasi GPS terburuk yang masih dipakai untuk menilai lokasi (meter).'),
  ('reputasi_periode_hari', '90', 'Periode perhitungan reputasi (hari).'),
  ('reputasi_minimal_nota', '5', 'Di bawah jumlah nota ini tampil Belum ada rating.'),
  ('tautan_nota_berlaku_hari', '30', 'Masa berlaku tautan nota WA (hari), kecuali nota lunas lebih dulu.');

-- Satu baris per UMKM, sehingga label hanya dapat diberikan sekali per akun.
create table public.label_merintis (
  umkm_id uuid primary key references public.umkm (id) on delete cascade,
  mulai_pada timestamptz not null default now(),
  berakhir_pada timestamptz,
  alasan_berakhir text check (alasan_berakhir in ('syarat_tidak_terpenuhi', 'masa_habis')),
  check ((berakhir_pada is null) = (alasan_berakhir is null))
);

-- ---------------------------------------------------------------------------
-- Hak akses dan RLS
-- ---------------------------------------------------------------------------

alter table public.nota enable row level security;
alter table public.nota_versi enable row level security;
alter table public.nota_input enable row level security;
alter table public.nota_baris enable row level security;
alter table public.nota_peristiwa enable row level security;
alter table public.pembayaran enable row level security;
alter table public.nota_tautan enable row level security;
alter table public.notifikasi enable row level security;
alter table public.pengaturan enable row level security;
alter table public.label_merintis enable row level security;

revoke all on public.nota, public.nota_versi, public.nota_input, public.nota_baris,
  public.nota_peristiwa, public.pembayaran, public.nota_tautan, public.notifikasi,
  public.pengaturan, public.label_merintis
  from anon, authenticated;

grant select on public.nota, public.nota_versi, public.nota_input, public.nota_baris,
  public.nota_peristiwa, public.pembayaran
  to authenticated;

create policy "nota dibaca para pihak" on public.nota
  for select to authenticated
  using (privat.adalah_pihak_kemitraan(kemitraan_id));

create policy "versi nota dibaca para pihak" on public.nota_versi
  for select to authenticated
  using (privat.adalah_pihak_nota(nota_id));

create policy "input nota dibaca para pihak" on public.nota_input
  for select to authenticated
  using (exists (
    select 1 from public.nota_versi v
     where v.id = nota_versi_id and privat.adalah_pihak_nota(v.nota_id)
  ));

create policy "baris nota dibaca para pihak" on public.nota_baris
  for select to authenticated
  using (exists (
    select 1 from public.nota_versi v
     where v.id = nota_versi_id and privat.adalah_pihak_nota(v.nota_id)
  ));

create policy "riwayat nota dibaca para pihak" on public.nota_peristiwa
  for select to authenticated
  using (privat.adalah_pihak_nota(nota_id));

create policy "pembayaran dibaca para pihak" on public.pembayaran
  for select to authenticated
  using (privat.adalah_pihak_nota(nota_id));

-- nota_tautan: RLS aktif tanpa kebijakan, hanya service_role.

grant select on public.notifikasi to authenticated;
grant update (dibaca_pada) on public.notifikasi to authenticated;

create policy "notifikasi dibaca penerimanya" on public.notifikasi
  for select to authenticated
  using (penerima_id = (select auth.uid()));

create policy "notifikasi ditandai dibaca penerimanya" on public.notifikasi
  for update to authenticated
  using (penerima_id = (select auth.uid()))
  with check (penerima_id = (select auth.uid()));

grant select on public.pengaturan to anon, authenticated;
grant update (nilai) on public.pengaturan to authenticated;

create policy "pengaturan dibaca semua" on public.pengaturan
  for select to anon, authenticated
  using (true);

create policy "pengaturan diubah admin" on public.pengaturan
  for update to authenticated
  using ((select privat.adalah_admin()))
  with check ((select privat.adalah_admin()));

grant select on public.label_merintis to anon, authenticated;

create policy "label dibaca semua" on public.label_merintis
  for select to anon, authenticated
  using (true);

grant all on public.nota, public.nota_versi, public.nota_input, public.nota_baris,
  public.nota_peristiwa, public.pembayaran, public.nota_tautan, public.notifikasi,
  public.pengaturan, public.label_merintis
  to service_role;

-- Realtime untuk chat dan notifikasi. Penerima hanya menerima baris yang lolos RLS.
alter publication supabase_realtime add table public.pesan, public.notifikasi;
