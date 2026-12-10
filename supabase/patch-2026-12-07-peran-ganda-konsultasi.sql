-- ============================================================================
-- MWCNU Pondok Aren — Akses Konsultasi untuk akun yang sudah punya peran CMS
-- File: supabase/patch-2026-12-07-peran-ganda-konsultasi.sql
--
-- MASALAH
--   Sebelum patch ini, satu akun di `public.staff` hanya punya SATU peran CMS
--   (constraint staff_role_allowed) dan akses Konsultasi hanya dimiliki akun
--   yang ditambahkan manual ke tabel `consultation_staff_roles` lewat SQL
--   Editor. Akibatnya akun Jurnalis/Penulis tidak dapat dijadikan penjawab
--   Konsultasi (konsultan/reviewer/admin konsultasi) dari CMS, dan yang bisa
--   mengakses Konsultasi hanya terbatas pada Super Admin yang dikelola manual.
--
-- DESAIN
--   Setiap akun punya dua job terpisah:
--     1. Peran CMS  -> `public.staff.role`  (super_admin/pengurus/jurnalis/ustadz)
--     2. Akses Konsultasi -> `public.staff.konsultasi_role`
--                            (konsultan/reviewer/admin_konsultasi, atau kosong)
--   Keduanya dapat berbeda: seorang Jurnalis boleh sekaligus konsultan, atau
--   pengurus sekaligus admin konsultasi. Relasi ke tabel konsultasi tetap
--   dijaga trigger CMS: satu akun hanya memiliki satu baris di
--   `consultation_staff_roles` (baris lama ditimpa saat pilihan diubah — tidak
--   pernah lebih dari satu peran Konsultasi).
--
-- PERUBAHAN DI DATABASE
--   1. Kolom baru `staff.konsultasi_role` + constraint nilai yang sah
--      (idempotent: ADD COLUMN IF NOT EXISTS  -> tidak menghapus data).
--   2. Trigger sinkronisasi `staff_sync_konsultasi`:
--        * INSERT / UPDATE  -> baris `consultation_staff_roles` dibuat (insert) atau
--          peran pada baris yang sudah ada ditimpa; email dihapus bila pilihan
--          dikosongkan atau email pengelola berubah.
--        * DELETE staff     -> baris konsultasi ikut dihapus.
--      Tabel `consultation_staff_roles` ber-PK `email`, sehingga satu akun bukan
--      pemilik lebih dari satu baris peran Konsultasi — peran berbeda ditimpa,
--      bukan ditambahkan.
--   3. Penyalinan awal data yang sudah ada: pilihan Konsultasi lama menjadi
--      `staff.konsultasi_role` (bila email tercatat di staff).
--   4. Tabel `consultation_staff_roles` TIDAK diubah strukturnya, RLS tetap
--      deny-by-default, dan tidak ada policy baru untuk anon/authenticated.
--      Akses ditulis lewat trigger SECURITY DEFINER — bukan jalur baru dari
--      browser.
--   5. Tidak ada perubahan pada RPC, Edge Functions, atau definisi trigger
--      Konsultasi yang sudah ada — modul Konsultasi tetap berperilaku sama.
--      Modul ini juga aman dijalankan sebelum Konsultasi terpasang: trigger
--      sinkronisasi dan penyalinan data dilewati otomatis (lebih lengkap).
--
-- SIFAT: idempotent. Aman dijalankan ulang. Tidak menghapus data.
-- PRASYARAT: supabase/schema.sql (tabel staff). SQL001..SQL006 Konsultasi
--   disarankan sudah terpasang agar sinkronisasi langsung aktif.
-- ROLLBACK: supabase/patch-2026-12-07-peran-ganda-konsultasi-rollback.sql
-- ============================================================================

-- --------------------------------------------------------------------------
-- 1) Kolom pilihan akses Konsultasi pada PENGELOLA
-- --------------------------------------------------------------------------
alter table public.staff add column if not exists konsultasi_role text;
alter table public.staff drop constraint if exists staff_konsultasi_role_allowed;
alter table public.staff add constraint staff_konsultasi_role_allowed
  check (konsultasi_role is null or konsultasi_role in ('konsultan','reviewer','admin_konsultasi'));

-- --------------------------------------------------------------------------
-- 2) Trigger sinkronisasi STAFF -> consultation_staff_roles
--    SECURITY DEFINER: tabel consultation_* tidak punya policy tulis untuk
--    authenticated (deny-by-default). Fungsi hanya menulis baris milik email
--    baris yang sedang diproses.
-- --------------------------------------------------------------------------
create or replace function public.staff_sync_konsultasi()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op in ('INSERT','UPDATE') then
    -- Email berubah: baris peran milik email lama tidak lagi mewakili akun ini.
    if tg_op = 'UPDATE' and new.email is distinct from old.email then
      delete from public.consultation_staff_roles r where r.email = old.email;
    end if;

    if new.konsultasi_role is null then
      -- Pilihan dikosongkan: cabut akses Konsultasi akun ini.
      delete from public.consultation_staff_roles r where r.email = new.email;
    elsif exists (select 1 from public.consultation_staff_roles r where r.email = new.email) then
      -- Ubah peran di baris yang sudah ada. Bila akun masih memiliki penugasan
      -- aktif, FK RESTRICT akan menolak perubahan — CMS menampilkan galat dan
      -- tidak ada data penugasan yang hilang diam-diam.
      update public.consultation_staff_roles r
         set role_konsultasi = new.konsultasi_role,
             aktif = true,
             catatan = 'Ditetapkan dari CMS Pengelola',
             dibuat_oleh = 'cms',
             updated_at = now()
       where r.email = new.email;
    else
      insert into public.consultation_staff_roles
        (email, role_konsultasi, aktif, catatan, dibuat_oleh)
      values
        (new.email, new.konsultasi_role, true, 'Ditetapkan dari CMS Pengelola', 'cms');
    end if;
  elsif tg_op = 'DELETE' then
    delete from public.consultation_staff_roles r where r.email = old.email;
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;

drop trigger if exists trg_staff_sync_konsultasi on public.staff;
do $$
begin
  -- Modul Konsultasi bersifat terpisah; bila tabel perannya belum ada, trigger
  -- tidak dibuat. Kolom tetap tersedia; jalankan ulang patch ini setelah modul
  -- Konsultasi terpasang agar sinkronisasi aktif.
  if to_regclass('public.consultation_staff_roles') is not null then
    create trigger trg_staff_sync_konsultasi
      after insert or update of email, konsultasi_role or delete on public.staff
      for each row execute function public.staff_sync_konsultasi();
  else
    raise notice 'consultation_staff_roles belum ada — trigger sinkronisasi dilewati';
  end if;
end $$;

-- --------------------------------------------------------------------------
-- 3) Penyalinan awal: baris peran Konsultasi yang sudah ada ke kolom pilihan
--    (dilewati otomatis bila modul Konsultasi belum terpasang)
-- --------------------------------------------------------------------------
do $$
begin
  if to_regclass('public.consultation_staff_roles') is not null then
    update public.staff s
       set konsultasi_role = r.role_konsultasi
      from public.consultation_staff_roles r
     where r.email = s.email
       and r.aktif
       and s.konsultasi_role is null;
  end if;
end $$;

