-- =====================================================================
-- Patch 2026-12-02: lampiran PDF artikel
--
-- Tujuan:
--   Menyediakan penyimpanan berkas PDF untuk lampiran artikel (mis. laporan
--   keuangan bendahara) yang dapat dibaca langsung dari halaman berita.
--
-- Dampak:
--   - Bucket publik baru "dokumen" (maks. 10 MB per berkas, hanya PDF).
--   - Staf konten (Super Admin, Pengurus, Editor, Jurnalis) boleh mengunggah.
--   - Ubah/hapus berkas hanya Super Admin, mengikuti pola bucket "media".
--   - Tidak ada perubahan tabel, kolom, data, atau policy tabel lain.
--
-- Cara menjalankan:
--   Supabase Dashboard > SQL Editor > New query > tempel seluruh berkas
--   ini > Run. Jalankan setelah memastikan backup/kebijakan organisasi.
--
-- Rollback:
--   delete from storage.objects where bucket_id = 'dokumen';
--   delete from storage.buckets where id = 'dokumen';
--   drop function if exists public.can_upload_dokumen();
-- =====================================================================

begin;

-- 1) Bucket publik untuk lampiran PDF.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dokumen', 'dokumen', true, 10485760, array['application/pdf'])
on conflict (id) do update set public = true, file_size_limit = 10485760,
  allowed_mime_types = array['application/pdf'];

-- 2) Siapa yang boleh mengunggah lampiran.
create or replace function public.can_upload_dokumen() returns boolean
language sql stable security definer set search_path = public as $$
  select public.staff_role() in ('super_admin','pengurus','editor','jurnalis')
$$;
revoke all on function public.can_upload_dokumen() from public, anon, authenticated;
grant execute on function public.can_upload_dokumen() to authenticated, service_role;

-- 3) Policy storage.objects untuk bucket "dokumen".
drop policy if exists dokumen_insert on storage.objects;
create policy dokumen_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'dokumen' and public.can_upload_dokumen());

drop policy if exists dokumen_update on storage.objects;
create policy dokumen_update on storage.objects for update to authenticated
  using (bucket_id = 'dokumen' and public.is_admin())
  with check (bucket_id = 'dokumen' and public.is_admin());

drop policy if exists dokumen_delete on storage.objects;
create policy dokumen_delete on storage.objects for delete to authenticated
  using (bucket_id = 'dokumen' and public.is_admin());

commit;

-- Verifikasi setelah patch:
--   select id, public, file_size_limit, allowed_mime_types
--   from storage.buckets where id = 'dokumen';
--   Hasil yang diharapkan: public = true, 10485760, {application/pdf}.
