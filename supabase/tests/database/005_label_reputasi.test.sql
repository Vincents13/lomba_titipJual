begin;
create extension if not exists pgtap with schema extensions;
select plan(13);
insert into auth.users(id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-0000000000f1','label-uji@contoh.test','{"nama":"Uji Label","peran":"umkm"}'),
 ('00000000-0000-0000-0000-0000000000f2','label-toko@contoh.test','{"nama":"Uji Toko","peran":"toko"}');
insert into public.umkm(id,nama_usaha,lama_usaha,kelurahan,kota) values ('00000000-0000-0000-0000-0000000000f1','Uji Label','1_2_tahun','Uji','Uji');
insert into public.umkm_privat(umkm_id,rentang_omzet) values ('00000000-0000-0000-0000-0000000000f1','5_25_juta');
insert into public.toko(id,nama,jenis,alamat,kota,lokasi) values ('00000000-0000-0000-0000-0000000000f2','Uji Toko','kafe','Alamat Uji','Uji','SRID=4326;POINT(112.75 -7.27)');
select ok(exists(select 1 from public.label_aktif() where umkm_id='00000000-0000-0000-0000-0000000000f1'),'profil baru memenuhi label');
select is((select persen from public.reputasi_ringkas('umkm',array['00000000-0000-0000-0000-0000000000f1'::uuid])),null::numeric,'UMKM tanpa nota tidak punya rating');
select is((select jumlah_nota from public.reputasi_ringkas('toko',array['00000000-0000-0000-0000-0000000000f2'::uuid])),0,'toko tanpa nota');
-- Five confirmed visits; four accepted payments on time, one overdue unpaid.
insert into public.kemitraan(id,umkm_id,toko_id,status) values ('00000000-0000-0000-0000-0000000000f3','00000000-0000-0000-0000-0000000000f1','00000000-0000-0000-0000-0000000000f2','aktif');
insert into public.kontrak(id,kemitraan_id,versi,jenis_jatuh_tempo,aturan_retur,diusulkan_oleh) values ('00000000-0000-0000-0000-0000000000f4','00000000-0000-0000-0000-0000000000f3',1,'saat_kunjungan','Uji retur','00000000-0000-0000-0000-0000000000f1');
insert into public.produk(id,umkm_id,nama,kategori,harga_jual,harga_setor_standar,masa_simpan_hari) values ('00000000-0000-0000-0000-0000000000f5','00000000-0000-0000-0000-0000000000f1','Produk Uji Rating','camilan',10000,8000,60);
insert into public.surat_titip(id,kemitraan_id,kontrak_id,dibuat_oleh,id_permintaan) values ('00000000-0000-0000-0000-0000000000f6','00000000-0000-0000-0000-0000000000f3','00000000-0000-0000-0000-0000000000f4','00000000-0000-0000-0000-0000000000f1',gen_random_uuid());
insert into public.surat_titip_item(id,surat_titip_id,produk_id,jumlah,sisa,kedaluwarsa,harga_jual,harga_setor) values ('00000000-0000-0000-0000-0000000000f7','00000000-0000-0000-0000-0000000000f6','00000000-0000-0000-0000-0000000000f5',100,50,current_date+60,10000,8000);
insert into public.nota(nomor,kemitraan_id,kontrak_id,status,total_tagihan,dihitung_pada,jatuh_tempo,dikonfirmasi_pada,dibuat_oleh,id_permintaan)
select 'UJI-RATING-'||i,'00000000-0000-0000-0000-0000000000f3','00000000-0000-0000-0000-0000000000f4',case when i<=4 then 'lunas'::public.status_nota else 'belum_dibayar'::public.status_nota end,64000,now()-interval '3 days',(now() at time zone 'Asia/Jakarta')::date-2,now()-interval '3 days','00000000-0000-0000-0000-0000000000f1',gen_random_uuid() from generate_series(1,5) i;
insert into public.nota_versi(nota_id,versi,total_tagihan,dibuat_oleh) select id,1,64000,'00000000-0000-0000-0000-0000000000f1' from public.nota where nomor like 'UJI-RATING-%';
insert into public.nota_baris(nota_versi_id,surat_titip_item_id,produk_id,sisa_awal,retur,ditarik,laku,sisa_akhir,harga_jual,harga_setor) select v.id,'00000000-0000-0000-0000-0000000000f7','00000000-0000-0000-0000-0000000000f5',20,1,1,8,10,10000,8000 from public.nota_versi v join public.nota n on n.id=v.nota_id where n.nomor like 'UJI-RATING-%';
insert into public.nota_peristiwa(nota_id,jenis,versi,pelaku_id) select id,'dikonfirmasi',1,'00000000-0000-0000-0000-0000000000f2' from public.nota where nomor like 'UJI-RATING-%';
insert into public.pembayaran(nota_id,metode,jumlah,ditandai_oleh,ditandai_pada,status) select id,'tunai',64000,'00000000-0000-0000-0000-0000000000f2',now()-interval '3 days','diterima' from public.nota where nomor like 'UJI-RATING-%' and status='lunas';
select is((select persen from public.reputasi_ringkas('umkm',array['00000000-0000-0000-0000-0000000000f1'::uuid])),80::numeric,'tingkat laku mengabaikan barang tersisa');
select is((select persen from public.reputasi_ringkas('toko',array['00000000-0000-0000-0000-0000000000f2'::uuid])),80::numeric,'empat dari lima nota tepat waktu');
update public.nota_peristiwa set via_tautan=true where nota_id=(select id from public.nota where nomor='UJI-RATING-5');
select is((select jumlah_nota from public.reputasi_ringkas('umkm',array['00000000-0000-0000-0000-0000000000f1'::uuid])),4,'konfirmasi lewat tautan dikecualikan');
select is((select persen from public.reputasi_ringkas('umkm',array['00000000-0000-0000-0000-0000000000f1'::uuid])),null::numeric,'empat nota tidak cukup untuk rating UMKM');
select is((select persen from public.reputasi_ringkas('toko',array['00000000-0000-0000-0000-0000000000f2'::uuid])),null::numeric,'empat nota tidak cukup untuk rating toko');
update public.label_merintis set mulai_pada=now()-interval '91 days' where umkm_id='00000000-0000-0000-0000-0000000000f1';
select ok(not exists(select 1 from public.label_aktif() where umkm_id='00000000-0000-0000-0000-0000000000f1'),'label lewat batas tidak tampil');
select public.rawat_label_merintis();
select is((select alasan_berakhir from public.label_merintis where umkm_id='00000000-0000-0000-0000-0000000000f1'),'masa_habis','masa habis tercatat');
select public.rawat_label_merintis();
select ok(not exists(select 1 from public.label_aktif() where umkm_id='00000000-0000-0000-0000-0000000000f1'),'tidak diberikan kembali');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000f2","role":"authenticated"}',true);
select throws_ok($$select public.rawat_label_merintis()$$,'42501',null,'pengguna biasa tidak dapat menjalankan job');
select is((select count(*) from public.umkm_privat where umkm_id='00000000-0000-0000-0000-0000000000f1'),0::bigint,'omzet privat tetap tertutup');
select * from finish();
rollback;
