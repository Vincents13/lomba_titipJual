-- Label sekali seumur akun; data privat dipakai hanya untuk menghitung kelayakan.
create function privat.angka_pengaturan(p_kunci text) returns integer
language sql stable set search_path = '' as $$
  select (nilai #>> '{}')::integer from public.pengaturan where kunci = p_kunci;
$$;
create function privat.syarat_merintis(p_id uuid) returns integer
language sql stable set search_path = '' as $$
  select ((coalesce((select nilai from public.pengaturan where kunci='label_lama_usaha') ? u.lama_usaha::text,false))::int
    + (coalesce((select nilai from public.pengaturan where kunci='label_rentang_omzet') ? p.rentang_omzet::text,false))::int
    + ((select count(distinct coalesce(k.toko_id, m.diklaim_toko_id, k.toko_mandiri_id))
        from public.kemitraan k left join public.toko_mandiri m on m.id=k.toko_mandiri_id
        where k.umkm_id=u.id and (
          exists(select 1 from public.surat_titip s where s.kemitraan_id=k.id and s.diantar_pada >= now()-make_interval(days=>privat.angka_pengaturan('toko_aktif_hari')))
          or exists(select 1 from public.nota n where n.kemitraan_id=k.id and n.dihitung_pada >= now()-make_interval(days=>privat.angka_pengaturan('toko_aktif_hari')))
        )) < privat.angka_pengaturan('label_toko_aktif_kurang_dari'))::int)
  from public.umkm u join public.umkm_privat p on p.umkm_id=u.id where u.id=p_id;
$$;
create function privat.perbarui_merintis(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare layak boolean; batas interval;
begin
  -- Serialisasi perubahan label untuk UMKM yang sama.
  perform 1 from public.umkm where id=p_id for update;
  if not found then return; end if;
  layak := coalesce(privat.syarat_merintis(p_id) >= privat.angka_pengaturan('label_syarat_minimal'),false);
  batas := make_interval(days=>privat.angka_pengaturan('label_masa_hari'));
  update public.label_merintis set
    berakhir_pada=case when mulai_pada+batas<=now() then mulai_pada+batas else now() end,
    alasan_berakhir=case when mulai_pada+batas<=now() then 'masa_habis' else 'syarat_tidak_terpenuhi' end
  where umkm_id=p_id and berakhir_pada is null and (not layak or mulai_pada+batas<=now());
  if layak then
    insert into public.label_merintis(umkm_id) values(p_id) on conflict(umkm_id) do nothing;
  end if;
end;
$$;
create function privat.pemicu_merintis() returns trigger
language plpgsql security definer set search_path = '' as $$
declare uid uuid;
begin
  if TG_TABLE_NAME='umkm' then uid:=new.id;
  elsif TG_TABLE_NAME='umkm_privat' then uid:=new.umkm_id;
  else select umkm_id into uid from public.kemitraan where id=new.kemitraan_id;
  end if;
  perform privat.perbarui_merintis(uid);
  return new;
end;
$$;
create trigger label_profil after insert or update of lama_usaha on public.umkm for each row execute function privat.pemicu_merintis();
create trigger label_privat after insert or update of rentang_omzet on public.umkm_privat for each row execute function privat.pemicu_merintis();
create trigger label_pengantaran after insert or update of diantar_pada on public.surat_titip for each row execute function privat.pemicu_merintis();
create trigger label_nota after insert or update of dihitung_pada on public.nota for each row execute function privat.pemicu_merintis();
-- Job pemeliharaan dapat dipanggil oleh service_role, bukan pengguna biasa.
create function public.rawat_label_merintis() returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid;
begin
  for uid in select id from public.umkm order by id loop
    perform privat.perbarui_merintis(uid);
  end loop;
end;
$$;
revoke all on function privat.angka_pengaturan(text), privat.syarat_merintis(uuid), privat.perbarui_merintis(uuid), privat.pemicu_merintis() from public, anon, authenticated;
revoke all on function public.rawat_label_merintis() from public, anon, authenticated;
grant execute on function public.rawat_label_merintis() to service_role;
select public.rawat_label_merintis();
-- Ringkasan label aktif, tanpa data privat.
create function public.label_aktif() returns table(umkm_id uuid,mulai_pada timestamptz,berlaku_sampai timestamptz)
language sql stable security definer set search_path = '' as $$
  select l.umkm_id,l.mulai_pada,l.mulai_pada+make_interval(days=>privat.angka_pengaturan('label_masa_hari'))
  from public.label_merintis l where l.berakhir_pada is null
  and l.mulai_pada+make_interval(days=>privat.angka_pengaturan('label_masa_hari'))>now()
  and privat.syarat_merintis(l.umkm_id)>=privat.angka_pengaturan('label_syarat_minimal');
$$;
revoke all on function public.label_aktif() from public;
grant execute on function public.label_aktif() to anon,authenticated;
-- Ringkasan publik, tanpa nota, identitas pembayar atau jumlah uang.
-- Rumus sementara sesuai usulan PRD: laku/(laku+retur+ditarik), lewat tempo tanpa bayar = tidak tepat waktu.
create function public.reputasi_ringkas(p_peran text,p_ids uuid[])
returns table(id uuid,jumlah_nota integer,persen numeric)
language sql stable security definer set search_path = '' as $$
 with sah as (
  select n.*, k.umkm_id,k.toko_id
  from public.nota n join public.kemitraan k on k.id=n.kemitraan_id
  join public.nota_versi v on v.nota_id=n.id and v.versi=n.versi_berlaku
  where k.toko_id is not null and p_peran in ('umkm','toko')
    and (case when p_peran='umkm' then k.umkm_id else k.toko_id end)=any(p_ids)
    and n.dikonfirmasi_pada >= now()-make_interval(days=>privat.angka_pengaturan('reputasi_periode_hari'))
    and n.status in ('belum_dibayar','dibayar_menurut_toko','lunas')
    and v.dibuat_oleh=k.umkm_id
    and exists(select 1 from public.nota_peristiwa e where e.nota_id=n.id and e.versi=n.versi_berlaku and e.jenis='dikonfirmasi' and e.pelaku_id=k.toko_id and not e.via_tautan)
    and not exists(select 1 from public.nota_peristiwa e where e.nota_id=n.id and e.via_tautan)
    and not exists(select 1 from public.pembayaran p where p.nota_id=n.id and p.via_tautan)
 ), laku as (
  select s.umkm_id,count(distinct s.id)::integer as j, sum(b.laku)::numeric as a,sum(b.laku::bigint+b.retur+b.ditarik)::numeric as z
  from sah s join public.nota_versi v on v.nota_id=s.id and v.versi=s.versi_berlaku
  join public.nota_baris b on b.nota_versi_id=v.id group by s.umkm_id
 ), setor as (
  select s.toko_id,count(*)::integer as j,
    count(*) filter(where (p.bayar at time zone 'Asia/Jakarta')::date<=s.jatuh_tempo)::numeric as a,count(*)::numeric as z
  from sah s left join lateral (select min(ditandai_pada) as bayar from public.pembayaran p where p.nota_id=s.id and p.status='diterima' and not p.via_tautan and p.ditandai_oleh in (s.umkm_id,s.toko_id)) p on true
  where s.jatuh_tempo is not null and (p.bayar is not null or (s.status='belum_dibayar' and s.jatuh_tempo < (now() at time zone 'Asia/Jakarta')::date))
  group by s.toko_id
 ), gabung as (
  select umkm_id as uid,j,a,z from laku where p_peran='umkm'
  union all select toko_id,j,a,z from setor where p_peran='toko'
 )
 select i.uid,coalesce(g.j,0),case when g.j>=privat.angka_pengaturan('reputasi_minimal_nota') then round(100*g.a/nullif(g.z,0),0) end
 from (select distinct unnest(p_ids) as uid) i left join gabung g on g.uid=i.uid
 where (p_peran='umkm' and exists(select 1 from public.umkm u where u.id=i.uid)) or (p_peran='toko' and exists(select 1 from public.toko t where t.id=i.uid));
$$;
revoke all on function public.reputasi_ringkas(text,uuid[]) from public;
grant execute on function public.reputasi_ringkas(text,uuid[]) to anon,authenticated;
