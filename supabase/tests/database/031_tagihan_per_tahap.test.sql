-- Tes tagihan per tahap bayar: kunjungan baru di hari yang sama tidak tergabung dengan kunjungan
-- yang sudah lunas atau sudah ditandai bayar (laporan pemilik 16 Des: NT-0066 dan NT-0067 lunas,
-- NT-0068 baru, tagihan tampil Rp518.000).
-- Jalankan: npx supabase test db
-- Bu Sri titip ke Kedai Nol (bayar tiap kunjungan), tiga kunjungan hari ini, tiap kunjungan
-- 5 Keripik laku × Rp9.600 = Rp48.000.

begin;

create extension if not exists pgtap with schema extensions;

select plan(9);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000003111', 'sri31@contoh.test', '{"nama": "Bu Sri", "peran": "umkm"}'),
  ('00000000-0000-0000-0000-000000003112', 'nol31@contoh.test', '{"nama": "Pak Nol", "peran": "toko"}');

create function pg_temp.sebagai(p uuid)
returns void
language sql
as $$
  select set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
$$;

-- Bu Sri menghitung sisa Keripik, lalu toko mengonfirmasi.
create function pg_temp.kunjungan(p_sisa integer)
returns uuid
language plpgsql
as $$
declare
  v uuid;
begin
  perform pg_temp.sebagai('00000000-0000-0000-0000-000000003111');
  v := public.hitung_sisa(current_setting('uji.km')::uuid,
    jsonb_build_array(jsonb_build_object('produk_id', current_setting('uji.keripik'),
      'sisa_akhir', p_sisa, 'retur', 0, 'ditarik', 0)),
    null, null, null, null, gen_random_uuid());
  perform pg_temp.sebagai('00000000-0000-0000-0000-000000003112');
  perform public.konfirmasi_nota(v, 1);
  return v;
end;
$$;

set local role authenticated;

select pg_temp.sebagai('00000000-0000-0000-0000-000000003112');
select public.simpan_profil_toko('Kedai Nol', 'warung', 'Jl. Nol 1', 'Gubeng', 'Surabaya',
  '{camilan}', -7.28, 112.76);

select pg_temp.sebagai('00000000-0000-0000-0000-000000003111');
select public.simpan_profil_umkm('Dapur Bu Sri', '1_2_tahun', '5_25_juta', 'Rungkut', 'Surabaya');
select public.buat_produk('Keripik Tempe', 'camilan', 12000, 9600, 60, 6500);
select set_config('uji.keripik', (select id::text from public.produk
  where umkm_id = '00000000-0000-0000-0000-000000003111' and nama = 'Keripik Tempe'), true);
select set_config('uji.km', public.ajukan_kemitraan('00000000-0000-0000-0000-000000003112',
  jsonb_build_array(jsonb_build_object('produk_id', current_setting('uji.keripik'),
    'harga_jual', 12000, 'harga_setor', 9600)),
  'saat_kunjungan', null, null, 'Barang rusak dikembalikan saat kunjungan.', null, null)::text, true);

select pg_temp.sebagai('00000000-0000-0000-0000-000000003112');
select public.setujui_kontrak((select id from public.kontrak
  where kemitraan_id = current_setting('uji.km')::uuid and versi = 1));

reset role;
with s as (
  insert into public.surat_titip (kemitraan_id, kontrak_id, diantar_pada, dibuat_oleh, id_permintaan)
  select k.id, kt.id, now() - interval '1 hour', k.umkm_id, gen_random_uuid()
    from public.kemitraan k join public.kontrak kt on kt.kemitraan_id = k.id and kt.versi = 1
   where k.id = current_setting('uji.km')::uuid
  returning id
)
insert into public.surat_titip_item (surat_titip_id, produk_id, jumlah, sisa, kedaluwarsa, harga_jual, harga_setor)
select s.id, current_setting('uji.keripik')::uuid, 50, 50, date '2027-03-01', 12000, 9600 from s;
set local role authenticated;

-- Kunjungan 1: toko bayar, UMKM terima → lunas.
select set_config('uji.n1', pg_temp.kunjungan(45)::text, true);
select pg_temp.sebagai('00000000-0000-0000-0000-000000003112');
select public.bayar_tagihan(current_setting('uji.n1')::uuid, 'tunai');
select pg_temp.sebagai('00000000-0000-0000-0000-000000003111');
select public.terima_tagihan(current_setting('uji.n1')::uuid);

-- Satu transaksi tes memakai now() yang sama; geser waktu bayar kunjungan 1 agar terlihat seperti
-- dibayar 5 menit lebih awal, terpisah dari pembayaran kunjungan 2 nanti.
reset role;
update public.pembayaran set ditandai_pada = ditandai_pada - interval '5 minutes'
 where nota_id = current_setting('uji.n1')::uuid;
set local role authenticated;

-- Kunjungan 2 di hari yang sama.
select set_config('uji.n2', pg_temp.kunjungan(40)::text, true);

select is(
  (select jatuh_tempo from public.nota where id = current_setting('uji.n1')::uuid),
  (select jatuh_tempo from public.nota where id = current_setting('uji.n2')::uuid),
  'kedua kunjungan punya jatuh tempo yang sama'
);

reset role;
select is(
  (select count(*)::int from privat.nota_satu_tagihan(current_setting('uji.n2')::uuid)), 1,
  'kunjungan baru tidak tergabung dengan kunjungan yang sudah lunas'
);
set local role authenticated;

select pg_temp.sebagai('00000000-0000-0000-0000-000000003112');
select is(
  public.bayar_tagihan(current_setting('uji.n2')::uuid, 'transfer'), 1,
  'toko hanya menandai bayar satu kunjungan (Rp48.000), bukan ikut yang sudah lunas'
);

-- Kunjungan 3 sesudah kunjungan 2 ditandai bayar, masih hari yang sama.
select set_config('uji.n3', pg_temp.kunjungan(35)::text, true);

reset role;
select is(
  (select count(*)::int from privat.nota_satu_tagihan(current_setting('uji.n2')::uuid)), 1,
  'kunjungan yang sudah ditandai bayar terpisah dari kunjungan baru'
);
set local role authenticated;

select pg_temp.sebagai('00000000-0000-0000-0000-000000003111');
select is(
  public.terima_tagihan(current_setting('uji.n2')::uuid), 1,
  'Uang sudah diterima hanya melunasi kunjungan yang ditandai bayar'
);
select is(
  (select status::text from public.nota where id = current_setting('uji.n2')::uuid), 'lunas',
  'kunjungan 2 lunas'
);
select is(
  (select status::text from public.nota where id = current_setting('uji.n3')::uuid), 'belum_dibayar',
  'kunjungan 3 tetap belum dibayar: uangnya belum diterima'
);

reset role;
select is(
  (select count(*)::int from privat.nota_satu_tagihan(current_setting('uji.n1')::uuid)), 1,
  'kunjungan 1 dan 2 lunas tetapi dibayar terpisah: dua tagihan lunas, bukan satu'
);
select is(
  (select array_agg(id::text) from privat.nota_satu_tagihan(current_setting('uji.n3')::uuid)),
  array[current_setting('uji.n3')],
  'tagihan yang masih harus dibayar hanya berisi kunjungan 3'
);

select * from finish();
rollback;
