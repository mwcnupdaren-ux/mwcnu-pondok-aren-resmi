-- ============================================================================
-- MWCNU Pondok Aren — Hapus postingan & komentar linimasa (RPC)
-- File: supabase/patch-2026-12-11-hapus-postingan-linimasa.sql
--
-- MASALAH
--   Tombol "Hapus postingan" di aplikasi selalu gagal. Aplikasi menghapus
--   dengan PATCH `posts` SET deleted_at = now() (hapus lunak). Di PostgreSQL,
--   baris hasil UPDATE harus tetap lolos policy SELECT. Policy `posts_read`
--   berbunyi `deleted_at is null`, sehingga begitu deleted_at diisi, baris
--   baru tidak lagi terlihat dan UPDATE ditolak:
--     ERROR 42501: new row violates row-level security policy for table "posts"
--   Hal yang sama berlaku untuk `post_comments` (policy `comments_read`).
--   Membuktikan: UPDATE kolom lain (mis. body) berhasil, hanya deleted_at
--   yang gagal.
--
-- DESAIN
--   Policy SELECT sengaja dibiarkan ketat (postingan terhapus tidak boleh
--   terlihat lagi, termasuk oleh penulisnya). Penghapusan dilakukan lewat RPC
--   SECURITY DEFINER yang memeriksa hak terlebih dahulu, lalu menulis
--   deleted_at tanpa melewati RLS:
--     * delete_post(p_id uuid)    -> penulis, super admin, pengurus, editor
--     * delete_comment(p_id uuid) -> penulis komentar
--   Keduanya mengembalikan false bila baris sudah tidak ada (idempotent),
--   sehingga tombol yang ditekan dua kali tidak memunculkan error.
--
-- SIFAT: idempotent (CREATE OR REPLACE). Tidak menghapus data.
-- PRASYARAT: supabase/social_001_feed.sql sudah terpasang.
-- ROLLBACK: supabase/patch-2026-12-11-hapus-postingan-linimasa-rollback.sql
-- ============================================================================

-- 1) Hapus postingan --------------------------------------------------------
create or replace function public.delete_post(p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_author uuid;
begin
  if auth.uid() is null then
    raise exception 'Harus masuk terlebih dahulu' using errcode = '28000';
  end if;

  select p.author_id into v_author
    from public.posts p
   where p.id = p_id;

  if v_author is null then
    return false;
  end if;

  if not coalesce(
    v_author = auth.uid()
    or public.is_admin()
    or public.staff_role() in ('pengurus', 'editor'),
    false
  ) then
    raise exception 'Tidak berhak menghapus postingan ini' using errcode = '42501';
  end if;

  update public.posts
     set deleted_at = now()
   where id = p_id
     and deleted_at is null;

  return true;
end;
$$;

-- 2) Hapus komentar ---------------------------------------------------------
create or replace function public.delete_comment(p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_author uuid;
begin
  if auth.uid() is null then
    raise exception 'Harus masuk terlebih dahulu' using errcode = '28000';
  end if;

  select c.author_id into v_author
    from public.post_comments c
   where c.id = p_id;

  if v_author is null then
    return false;
  end if;

  if v_author <> auth.uid() then
    raise exception 'Tidak berhak menghapus komentar ini' using errcode = '42501';
  end if;

  update public.post_comments
     set deleted_at = now()
   where id = p_id
     and deleted_at is null;

  return true;
end;
$$;

-- 3) Hak akses --------------------------------------------------------------
revoke all on function public.delete_post(uuid) from public, anon;
revoke all on function public.delete_comment(uuid) from public, anon;
grant execute on function public.delete_post(uuid) to authenticated, service_role;
grant execute on function public.delete_comment(uuid) to authenticated, service_role;
