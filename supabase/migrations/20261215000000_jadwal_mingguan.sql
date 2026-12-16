-- Alur v2 (serah terima 14 Des 2026), bagian 1: jadwal bayar mingguan.
-- Nilai enum baru dipisah ke migrasi sendiri karena nilai enum yang baru ditambahkan baru boleh
-- dipakai (misalnya di CHECK) setelah transaksinya selesai.
alter type public.jenis_jatuh_tempo add value if not exists 'mingguan';
