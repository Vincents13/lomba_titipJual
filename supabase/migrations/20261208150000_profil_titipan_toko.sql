-- Profil menerima titipan (toko): pilihan tipe pengunjung dikunci agar filter Cari toko
-- bisa mencocokkan nilai yang sama. Kolom lain (saklar, kategori, kapasitas, jam buka,
-- jadwal setor, aturan retur) sudah ada dan ditulis pemilik toko langsung lewat RLS.

alter table public.toko
  add constraint toko_tipe_pengunjung_dikenal check (
    tipe_pengunjung <@ array['pelajar', 'mahasiswa', 'pekerja_kantor', 'keluarga', 'wisatawan', 'warga_sekitar']::text[]
  ),
  add constraint toko_jam_buka_format check (
    jam_buka is null or jam_buka ~ '^([01][0-9]|2[0-3])\.[0-5][0-9]–([01][0-9]|2[0-4])\.[0-5][0-9]$'
  );
