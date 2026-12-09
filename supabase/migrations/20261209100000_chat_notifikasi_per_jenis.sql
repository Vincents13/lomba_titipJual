-- Perbaikan notifikasi chat (20261209090000): sebelumnya notifikasi pesan ditahan bila
-- penerima punya notifikasi APA PUN yang belum dibaca untuk kemitraan yang sama. Akibatnya
-- notifikasi lama seperti "Ada usulan perubahan kontrak" yang belum dibuka membuat pesan
-- chat tidak pernah diberitahukan. Sekarang yang menahan hanya notifikasi pesan_baru.

create or replace function privat.notifikasi_pesan_baru()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_m public.kemitraan;
  v_penerima uuid;
  v_tautan text;
  v_pengirim text;
begin
  select * into v_m from public.kemitraan where id = new.kemitraan_id;
  -- Pesan yang dibuat dalam transaksi yang sama dengan kemitraannya (pesan pengajuan).
  if v_m.dibuat_pada = now() then
    return null;
  end if;

  v_penerima := case when new.pengirim_id = v_m.umkm_id then v_m.toko_id else v_m.umkm_id end;
  if v_penerima is null then
    return null;
  end if;
  v_tautan := privat.tautan_kemitraan(v_m, v_penerima);

  if exists (
    select 1 from public.notifikasi n
     where n.penerima_id = v_penerima and n.tautan = v_tautan and n.jenis = 'pesan_baru'
       and n.dibaca_pada is null
  ) then
    return null;
  end if;

  select coalesce(u.nama_usaha, t.nama, p.nama) into v_pengirim
    from public.profiles p
    left join public.umkm u on u.id = p.id
    left join public.toko t on t.id = p.id
   where p.id = new.pengirim_id;

  perform privat.kirim_notifikasi(
    v_penerima, 'pesan_baru', 'Pesan baru dari ' || coalesce(v_pengirim, 'mitra'),
    left(new.isi, 140), v_tautan
  );
  return null;
end;
$$;

revoke execute on function privat.notifikasi_pesan_baru() from public, anon, authenticated;
