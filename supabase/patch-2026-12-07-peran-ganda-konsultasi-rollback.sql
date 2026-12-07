-- ============================================================================
-- ROLLBACK — Akses Konsultasi untuk akun yang sudah punya peran CMS
-- File: supabase/patch-2026-12-07-peran-ganda-konsultasi-rollback.sql
--
-- Prasyarat: patch-2026-12-07-peran-ganda-konsultasi.sql sudah diterapkan.
--
-- YANG DIBATALKAN
--   1. Trigger `trg_staff_sync_konsultasi` + fungsi `staff_sync_konsultasi()`.
--   2. Kolom `staff.konsultasi_role` + constraint `staff_konsultasi_role_allowed`.
--
-- YANG TIDAK DIBATALKAN (disengaja)
--   Baris di `consultation_staff_roles` yang sudah dibuat lewat CMS tetap ada.
--   Peran Konsultasi yang sudah diberikan tidak dicabut oleh rollback —
--   pemberian/cabutan akses staf adalah keputusan manusia. Untuk mencabut,
--   gunakan CMS sebelum rollback, atau hapus baris tabel itu secara sadar.
--   Definisi trigger Konsultasi tidak disentuh karena patch ini tidak
--   mengubahnya.
--
-- SIFAT: idempotent (IF EXISTS), tidak menghapus data pengguna.
-- ============================================================================

drop trigger if exists trg_staff_sync_konsultasi on public.staff;
drop function if exists public.staff_sync_konsultasi();

alter table public.staff drop constraint if exists staff_konsultasi_role_allowed;
alter table public.staff drop column if exists konsultasi_role;
