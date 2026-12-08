begin;
create extension if not exists pgtap with schema extensions;
select plan(6);
insert into auth.users (id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-0000000000d1','produk1@contoh.test','{"nama":"UMKM A","peran":"umkm"}'),
 ('00000000-0000-0000-0000-0000000000d2','produk2@contoh.test','{"nama":"UMKM B","peran":"umkm"}');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000d1","role":"authenticated"}',true);
select public.simpan_profil_umkm('Usaha A','1_2_tahun','5_25_juta','Rungkut','Surabaya');
select public.buat_produk('Produk Awal','camilan',12000,9600,60,6500);
select lives_ok($$select public.ubah_produk((select id from public.produk where nama='Produk Awal'),'Produk Baru','camilan',13000,10000,30,7000)$$,'pemilik dapat mengubah produk');
select is((select harga_jual from public.produk where nama='Produk Baru'),13000,'harga diperbarui');
select is((select modal from public.produk_biaya where produk_id=(select id from public.produk where nama='Produk Baru')),7000,'modal diperbarui');
select throws_ok($$select public.ubah_produk((select id from public.produk where nama='Produk Baru'),'Produk Baru','camilan',1000,2000,30,8000)$$,'23514',null,'harga setor di atas harga jual ditolak');
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000d2","role":"authenticated"}',true);
select throws_ok($$select public.ubah_produk((select id from public.produk where nama='Produk Baru'),'Produk Curian','camilan',13000,10000,30,1)$$,'42501',null,'UMKM lain tidak dapat mengubah produk');
select is((select count(*) from public.produk_biaya where produk_id=(select id from public.produk where nama='Produk Baru')),0::bigint,'modal tidak terlihat oleh UMKM lain');
select * from finish();
rollback;
