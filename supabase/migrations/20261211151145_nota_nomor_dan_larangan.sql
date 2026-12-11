-- Pembantu nota: nomor nota global dan larangan hitung sisa selama nota sebelumnya belum selesai.
--
-- Keputusan pemilik 10 Des 2026 (PRD, "Antar dan hitung"):
--   * Nomor nota memakai satu urutan global: NT-0001, NT-0002, dan seterusnya. Nomor tetap
--     sama walau nota direvisi.
--   * Hitung sisa baru ditolak selama nota sebelumnya pada kemitraan yang sama masih menunggu
--     konfirmasi atau disanggah.
--
-- Keduanya hanya dipanggil RPC hitung sisa (SECURITY DEFINER), bukan oleh pengguna langsung.

-- ---------------------------------------------------------------------------
-- Nomor nota
-- ---------------------------------------------------------------------------

-- nextval tidak ikut dibatalkan bila transaksi gagal, sehingga nomor tidak pernah dipakai
-- ulang. Akibatnya boleh ada celah nomor; ini wajar dan tidak mengubah nota yang ada.
create sequence privat.nota_nomor_seq as bigint start with 1 minvalue 1;

revoke all on sequence privat.nota_nomor_seq from public, anon, authenticated;

-- NT- diikuti angka minimal 4 digit: NT-0001 … NT-9999, lalu NT-10000 tanpa terpotong.
create function privat.nomor_nota_berikutnya()
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_angka text := nextval('privat.nota_nomor_seq')::text;
begin
  -- lpad memotong teks yang lebih panjang dari targetnya, jadi panjang target tidak boleh
  -- lebih kecil dari panjang angka.
  return 'NT-' || lpad(v_angka, greatest(4, char_length(v_angka)), '0');
end;
$$;

-- ---------------------------------------------------------------------------
-- Hitung sisa berurutan
-- ---------------------------------------------------------------------------

-- Menolak hitung sisa baru bila kemitraan masih punya nota yang menunggu konfirmasi atau
-- disanggah. Status lain (belum dibayar, dibayar menurut toko, bermasalah, lunas) tidak
-- menghalangi. Pemanggil wajib sudah mengunci baris kemitraan (FOR UPDATE) agar dua hitung
-- sisa yang bersamaan tidak sama-sama lolos.
create function privat.pastikan_tidak_ada_nota_terbuka(p_kemitraan_id uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_nomor text;
  v_status public.status_nota;
begin
  select n.nomor, n.status into v_nomor, v_status
    from public.nota n
   where n.kemitraan_id = p_kemitraan_id
     and n.status in ('menunggu_konfirmasi', 'disanggah')
   order by n.dihitung_pada, n.nomor
   limit 1;

  if not found then
    return;
  end if;

  if v_status = 'menunggu_konfirmasi' then
    raise exception 'Nota % masih menunggu konfirmasi toko. Selesaikan dulu sebelum menghitung sisa lagi.',
      v_nomor using errcode = 'P0001';
  end if;
  raise exception 'Nota % sedang disanggah toko. Revisi atau selesaikan dulu sebelum menghitung sisa lagi.',
    v_nomor using errcode = 'P0001';
end;
$$;

revoke execute on function
  privat.nomor_nota_berikutnya(),
  privat.pastikan_tidak_ada_nota_terbuka(uuid)
  from public, anon, authenticated;
