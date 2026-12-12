-- Verifikasi lokasi toko dari kunjungan berulang (keputusan pemilik 12 Des).
--
-- Toko terdaftar menjadi "Lokasi terverifikasi" bila sejak pin terakhir diubah ada minimal
-- verifikasi_kunjungan_min kunjungan berstatus lokasi sesuai (surat titip atau hitung sisa, dari
-- UMKM mana pun) pada minimal verifikasi_hari_min tanggal WIB berbeda. Mengubah pin mencabut
-- verifikasi dan memulai hitungan dari nol. Toko mandiri tidak diverifikasi.
--
-- Hak tulis: pemilik toko hanya punya hak update/insert per kolom (migrasi 20261203100000) yang
-- tidak memuat lokasi_terverifikasi maupun lokasi_diubah_pada, jadi keduanya hanya diubah trigger
-- dan fungsi di migrasi ini. Trigger penjaga tambahan tidak diperlukan.

-- ---------------------------------------------------------------------------
-- Pengaturan
-- ---------------------------------------------------------------------------

insert into public.pengaturan (kunci, nilai, keterangan) values
  ('verifikasi_kunjungan_min', '3', 'Verifikasi lokasi toko: jumlah minimal kunjungan berstatus Sesuai lokasi sejak pin terakhir diubah.'),
  ('verifikasi_hari_min', '2', 'Verifikasi lokasi toko: kunjungan Sesuai lokasi harus terjadi di minimal sekian tanggal WIB berbeda.');

-- ---------------------------------------------------------------------------
-- Waktu pin terakhir diubah
-- ---------------------------------------------------------------------------

alter table public.toko add column lokasi_diubah_pada timestamptz;

-- Baris lama: pin dianggap ditetapkan saat toko dibuat. Trigger diubah_pada dimatikan sebentar agar
-- pengisian kolom baru tidak tampak sebagai perubahan profil.
alter table public.toko disable trigger toko_diubah_pada;
update public.toko set lokasi_diubah_pada = dibuat_pada;
alter table public.toko enable trigger toko_diubah_pada;

alter table public.toko
  alter column lokasi_diubah_pada set default now(),
  alter column lokasi_diubah_pada set not null;

comment on column public.toko.lokasi_diubah_pada is
  'Diisi sistem: waktu pin toko terakhir diubah. Kunjungan sebelum waktu ini tidak dihitung untuk verifikasi lokasi.';

-- Pin benar-benar berubah: catat waktunya dan cabut verifikasi. simpan_profil_toko selalu menulis
-- kolom lokasi (pin lama bila tidak ditandai ulang), jadi nilai dibandingkan, bukan daftar kolom.
create function privat.pemicu_pin_toko()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if extensions.st_asbinary(new.lokasi) is distinct from extensions.st_asbinary(old.lokasi) then
    new.lokasi_diubah_pada := now();
    new.lokasi_terverifikasi := false;
  end if;
  return new;
end;
$$;

revoke execute on function privat.pemicu_pin_toko() from public, anon, authenticated;

create trigger toko_pin_diubah
  before update of lokasi on public.toko
  for each row execute function privat.pemicu_pin_toko();

-- ---------------------------------------------------------------------------
-- Hitung verifikasi
-- ---------------------------------------------------------------------------

-- Hanya menaikkan ke true; pencabutan hanya lewat perubahan pin (privat.pemicu_pin_toko).
-- Waktu kunjungan: surat_titip.diantar_pada dan nota.dihitung_pada. Hanya kemitraan dengan
-- toko_id (toko terdaftar) yang dihitung; kunjungan ke toko mandiri, juga yang sudah diklaim
-- (klaim tidak memindah kemitraan), tidak ikut.
create function privat.perbarui_verifikasi_lokasi(p_toko_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sejak timestamptz;
  v_sudah boolean;
  v_jumlah integer;
  v_hari integer;
begin
  -- Kunci baris toko agar tidak bersaing dengan perubahan pin pada saat yang sama.
  select t.lokasi_diubah_pada, t.lokasi_terverifikasi into v_sejak, v_sudah
    from public.toko t
   where t.id = p_toko_id
   for update;
  if not found or v_sudah then
    return;
  end if;

  with kunjungan as (
    select s.diantar_pada as waktu
      from public.surat_titip s
      join public.kemitraan k on k.id = s.kemitraan_id
     where k.toko_id = p_toko_id
       and s.status_lokasi = 'sesuai'
       and s.diantar_pada > v_sejak
    union all
    select n.dihitung_pada
      from public.nota n
      join public.kemitraan k on k.id = n.kemitraan_id
     where k.toko_id = p_toko_id
       and n.status_lokasi = 'sesuai'
       and n.dihitung_pada > v_sejak
  )
  select count(*), count(distinct (waktu at time zone 'Asia/Jakarta')::date)
    into v_jumlah, v_hari
    from kunjungan;

  if v_jumlah >= privat.pengaturan_angka('verifikasi_kunjungan_min', 3)
     and v_hari >= privat.pengaturan_angka('verifikasi_hari_min', 2) then
    update public.toko set lokasi_terverifikasi = true where id = p_toko_id;
  end if;
end;
$$;

revoke execute on function privat.perbarui_verifikasi_lokasi(uuid) from public, anon, authenticated;

-- Kunjungan baru berstatus sesuai pada kemitraan toko terdaftar. Berjalan setelah label_nota /
-- label_pengantaran (urutan nama) dan tidak bergantung pada keduanya.
create function privat.pemicu_verifikasi_lokasi()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_toko_id uuid;
begin
  select k.toko_id into v_toko_id from public.kemitraan k where k.id = new.kemitraan_id;
  if v_toko_id is not null then
    perform privat.perbarui_verifikasi_lokasi(v_toko_id);
  end if;
  return null;
end;
$$;

revoke execute on function privat.pemicu_verifikasi_lokasi() from public, anon, authenticated;

create trigger verifikasi_lokasi_pengantaran
  after insert on public.surat_titip
  for each row
  when (new.status_lokasi = 'sesuai')
  execute function privat.pemicu_verifikasi_lokasi();

create trigger verifikasi_lokasi_nota
  after insert on public.nota
  for each row
  when (new.status_lokasi = 'sesuai')
  execute function privat.pemicu_verifikasi_lokasi();

-- ---------------------------------------------------------------------------
-- Isi ulang data lama
-- ---------------------------------------------------------------------------

select privat.perbarui_verifikasi_lokasi(t.id) from public.toko t order by t.id;
