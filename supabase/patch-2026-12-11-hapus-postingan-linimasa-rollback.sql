-- ============================================================================
-- Rollback: MWCNU Pondok Aren — Hapus postingan & komentar linimasa (RPC)
-- File: supabase/patch-2026-12-11-hapus-postingan-linimasa-rollback.sql
--
-- Menghapus kembali RPC delete_post/delete_comment. Aplikasi versi lama
-- (yang memakai PATCH `posts` SET deleted_at) akan kembali gagal menghapus;
-- data postingan/komentar yang sudah terlanjur dihapus TIDAK dikembalikan.
-- ============================================================================

drop function if exists public.delete_post(uuid);
drop function if exists public.delete_comment(uuid);
