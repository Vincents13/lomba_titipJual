begin;
create extension if not exists pgtap with schema extensions;
select plan(7);
insert into auth.users (id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-0000000000e1','cari-umkm@contoh.test','{"nama":"Uji Radius","peran":"umkm"}'),
 ('00000000-0000-0000-0000-0000000000e2','cari-dekat@contoh.test','{"nama":"Uji Dekat","peran":"toko"}'),
 ('00000000-0000-0000-0000-0000000000e3','cari-jauh@contoh.test','{"nama":"Uji Jauh","peran":"toko"}'),
 ('00000000-0000-0000-0000-0000000000e4','cari-tutup@contoh.test','{"nama":"Uji Tutup","peran":"toko"}');
insert into public.umkm(id,nama_usaha,lama_usaha,kelurahan,kota) values ('00000000-0000-0000-0000-0000000000e1','Uji Radius','1_2_tahun','Uji','Uji');
insert into public.umkm_privat(umkm_id,rentang_omzet,lokasi) values ('00000000-0000-0000-0000-0000000000e1','5_25_juta',extensions.st_setsrid(extensions.st_makepoint(0,0),4326)::extensions.geography);
insert into public.toko(id,nama,jenis,alamat,kota,lokasi,menerima_titipan) values
 ('00000000-0000-0000-0000-0000000000e2','Uji Dekat','kafe','Alamat Uji','Uji',extensions.st_setsrid(extensions.st_makepoint(0.01,0),4326)::extensions.geography,true),
 ('00000000-0000-0000-0000-0000000000e3','Uji Jauh','kafe','Alamat Uji','Uji',extensions.st_setsrid(extensions.st_makepoint(0.06,0),4326)::extensions.geography,true),
 ('00000000-0000-0000-0000-0000000000e4','Uji Tutup','kafe','Alamat Uji','Uji',extensions.st_setsrid(extensions.st_makepoint(0.01,0),4326)::extensions.geography,false);
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}',true);
select is((select lat from public.lokasi_cari_saya()),0::double precision,'lokasi milik sendiri');
select ok(exists(select 1 from public.cari_toko_radius(3) where id='00000000-0000-0000-0000-0000000000e2'),'toko dekat muncul');
select ok(not exists(select 1 from public.cari_toko_radius(3) where id='00000000-0000-0000-0000-0000000000e3'),'toko jauh tidak muncul');
select ok(exists(select 1 from public.cari_toko_radius(10) where id='00000000-0000-0000-0000-0000000000e3'),'radius lebih luas menemukan toko jauh');
select ok(not exists(select 1 from public.cari_toko_radius(10) where id='00000000-0000-0000-0000-0000000000e4'),'toko tidak menerima titipan dikecualikan');
select is((select count(*) from public.cari_toko_radius(101)),0::bigint,'radius di luar batas ditolak');
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000e2","role":"authenticated"}',true);
select is((select count(*) from public.lokasi_cari_saya()),0::bigint,'toko tidak dapat membaca lokasi privat UMKM');
select * from finish();
rollback;
