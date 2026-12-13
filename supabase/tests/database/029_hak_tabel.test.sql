-- Tes hak tabel: tabel baru di skema public otomatis mendapat semua hak (termasuk INSERT,
-- UPDATE, DELETE, TRUNCATE) untuk anon dan authenticated dari default privileges Supabase.
-- Setiap migrasi harus mencabutnya (`revoke all ... from anon, authenticated`) lalu memberi
-- kembali hanya yang perlu. Tes ini menangkap tabel yang lupa dicabut.
-- Jalankan: npx supabase test db

begin;

create extension if not exists pgtap with schema extensions;

select plan(4);

-- TRUNCATE, TRIGGER, dan REFERENCES tidak pernah dibutuhkan pengguna aplikasi.
select is(
  (select coalesce(string_agg(distinct table_name || ':' || grantee || ':' || privilege_type, ', '
                              order by table_name || ':' || grantee || ':' || privilege_type), '')
     from information_schema.role_table_grants
    where table_schema = 'public'
      and grantee in ('anon', 'authenticated')
      and privilege_type in ('TRUNCATE', 'TRIGGER', 'REFERENCES')),
  '',
  'tidak ada tabel public yang memberi TRUNCATE/TRIGGER/REFERENCES ke anon atau authenticated'
);

-- Tamu tidak pernah menulis langsung ke tabel.
select is(
  (select coalesce(string_agg(distinct table_name || ':' || privilege_type, ', '
                              order by table_name || ':' || privilege_type), '')
     from information_schema.role_table_grants
    where table_schema = 'public'
      and grantee = 'anon'
      and privilege_type in ('INSERT', 'UPDATE', 'DELETE')),
  '',
  'anon tidak punya hak INSERT/UPDATE/DELETE di tabel public mana pun'
);

-- ajakan_titip hanya dibaca; penulisan lewat ajak_titip dan tolak_ajakan.
select is(
  (select coalesce(string_agg(privilege_type, ',' order by privilege_type), '')
     from information_schema.role_table_grants
    where table_schema = 'public' and table_name = 'ajakan_titip' and grantee = 'authenticated'),
  'SELECT',
  'authenticated hanya punya SELECT di ajakan_titip'
);
select ok(
  not has_table_privilege('anon', 'public.ajakan_titip', 'SELECT'),
  'anon tidak dapat membaca ajakan_titip'
);

select * from finish();
rollback;
