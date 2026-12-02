-- =====================================================================
-- Patch 2026-12-02: kategori artikel kustom
--
-- Tujuan:
--   Mengizinkan Pengurus/Editor menyimpan artikel berita dengan kategori
--   baru yang dibuat lewat CMS (Pengaturan > Kategori & Subkategori).
--
-- Dampak:
--   - can_edit('berita', ...) untuk Pengurus tidak lagi mengunci kategori
--     ke Berita/Laporan/Literasi/Opini.
--   - Jurnalis TETAP hanya boleh Literasi/Opini (kebijakan editorial).
--   - Super Admin tetap boleh semua.
--   - Tidak ada perubahan tabel, kolom, data, atau policy RLS lain.
--
-- Cara menjalankan:
--   Supabase Dashboard > SQL Editor > New query > tempel seluruh berkas
--   ini > Run. Jalankan setelah memastikan backup/kebijakan organisasi.
--
-- Rollback (kembali ke aturan lama):
--   create or replace function public.can_edit(t text, d jsonb default '{}'::jsonb)
--   returns boolean language sql stable security definer set search_path = public as $$
--     select case public.staff_role()
--       when 'super_admin' then true
--       when 'pengurus' then (t = 'berita' and coalesce(d ->> 'kategori','Berita') in ('Berita','Laporan','Literasi','Opini'))
--         or t in ('agenda','video','galeri','kegiatan','majelis','penulis')
--       when 'jurnalis' then t = 'berita' and coalesce(d ->> 'kategori','') in ('Literasi','Opini')
--       when 'ustadz' then t = 'tanya_jawab'
--       else false end
--   $$;
-- =====================================================================

begin;

create or replace function public.can_edit(t text, d jsonb default '{}'::jsonb)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case public.staff_role()
    when 'super_admin' then true
    when 'pengurus' then t = 'berita' or t in ('agenda','video','galeri','kegiatan','majelis','penulis')
    when 'jurnalis' then t = 'berita' and coalesce(d ->> 'kategori','') in ('Literasi','Opini')
    when 'ustadz' then t = 'tanya_jawab'
    else false end
$$;

-- Pertahankan hak eksekusi yang sama seperti schema utama.
revoke all on function public.can_edit(text, jsonb) from public, anon, authenticated;
grant execute on function public.can_edit(text, jsonb) to anon, authenticated, service_role;

commit;

-- Verifikasi setelah patch:
--   select public.can_edit('berita', '{"kategori":"Laporan Keuangan"}'::jsonb);
--   Hasil yang diharapkan untuk akun Pengurus: true.
