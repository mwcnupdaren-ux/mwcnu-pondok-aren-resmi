-- ============================================================================
-- Rollback 011_member_admin — transaksional, hanya objek yang dibuat 011.
-- Catatan: rollback mengembalikan policy "own update" ke perilaku sebelum 011
-- (hanya status 'pending') dan menghapus tabel/RPC audit admin anggota.
-- ============================================================================
begin;

drop function if exists public.member_admin_tambah(
  text, uuid, text, text, text, text, text, text, date, text, text, text, text);
drop function if exists public.member_admin_ubah_email(text, uuid, text);
drop function if exists public.member_admin_siap_ubah_email(text, uuid);
drop function if exists public.member_admin_peran(text);

drop trigger if exists trg_member_admin_audit_append on public.member_admin_audit;
drop table if exists public.member_admin_audit;

drop policy if exists "own update" on public.profiles;
create policy "own update"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id and nia is null and status = 'pending')
  with check (auth.uid() = id and nia is null and status = 'pending');

do $$
declare
  v_sig text;
  v_sigs text[] := array[
    'public.member_admin_peran(text)',
    'public.member_admin_siap_ubah_email(text,uuid)',
    'public.member_admin_ubah_email(text,uuid,text)',
    'public.member_admin_tambah(text,uuid,text,text,text,text,text,text,date,text,text,text,text)'
  ];
begin
  if to_regclass('public.member_admin_audit') is not null then
    raise exception 'Rollback 011 gagal: tabel audit admin anggota masih ada';
  end if;
  if to_regclass('public.profiles') is null then
    raise exception 'Rollback 011 gagal: tabel profiles hilang';
  end if;
  foreach v_sig in array v_sigs loop
    if to_regprocedure(v_sig) is not null then
      raise exception 'Rollback 011 gagal: fungsi % masih ada', v_sig;
    end if;
  end loop;
  raise notice 'Rollback 011 OK: objek admin anggota dibatalkan; policy own update dikembalikan.';
end $$;

commit;
